import { Router } from 'express';
import { apiLimiter } from '../middleware/rateLimiters.js';
import mongoose from 'mongoose';
import { ProjectEvaluation } from '../models/ProjectEvaluation.js';
import { SystemDesignAttempt } from '../models/SystemDesignAttempt.js';
import { OnboardingProfile } from '../models/OnboardingProfile.js';
import { runCodeInIsolatedSandbox } from '../services/sandboxRunner.js';
import {
  DESIGN_DOMAINS,
  PROJECT_TASKS,
  SYSTEM_DESIGN_SCENARIOS,
  evaluateProjectDimensions,
  evaluateSystemDesign,
} from '../services/projectAndDesignEngine.js';
import { applyEvaluationToProfiles } from '../services/competencyService.js';
import { cacheInvalidateClient } from '../services/redisClient.js';
import { emitNotification, resolvePreferences } from '../services/notificationService.js';
import { sanitizeString } from '../validation/validateOnboarding.js';

const router = Router();
router.use(apiLimiter);

function ensureDb(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ error: 'MongoDB is not connected right now.', code: 'DB_UNAVAILABLE' });
    return false;
  }
  return true;
}

// ---------- PROMPT 8: PRACTICAL PROJECT EVALUATION ----------

router.get('/projects-eval/:clientId', async (req, res) => {
  if (!ensureDb(res)) return;
  const clientId = sanitizeString(req.params.clientId, 120);
  const history = await ProjectEvaluation.find({ clientId }).sort({ completedAt: -1 }).limit(15).lean();
  res.json({
    tasks: PROJECT_TASKS.map(({ tests, runnerWrapper, harnessEntry, ...pub }) => ({
      ...pub,
      testCount: tests.length,
    })),
    history,
  });
});

router.post('/projects-eval/:clientId/run', async (req, res) => {
  const taskId = sanitizeString(req.body?.taskId, 80);
  const code = typeof req.body?.code === 'string' ? req.body.code : '';
  const task = PROJECT_TASKS.find((t) => t.id === taskId);
  if (!task) { res.status(404).json({ error: 'Task not found.' }); return; }

  const wrappedCode = task.runnerWrapper ? task.runnerWrapper(code) : code;
  const entryName = task.harnessEntry || task.entryName;
  const runResult = await runCodeInIsolatedSandbox({ code: wrappedCode, entryName, tests: task.tests });
  res.json(runResult);
});

router.post('/projects-eval/:clientId/submit', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const taskId = sanitizeString(req.body?.taskId, 80);
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const explanation = sanitizeString(req.body?.explanation, 2500);
    const task = PROJECT_TASKS.find((t) => t.id === taskId);
    if (!task) { res.status(404).json({ error: 'Task not found.' }); return; }

    const wrappedCode = task.runnerWrapper ? task.runnerWrapper(code) : code;
    const entryName = task.harnessEntry || task.entryName;
    const runResult = await runCodeInIsolatedSandbox({ code: wrappedCode, entryName, tests: task.tests });

    const evaluated = evaluateProjectDimensions({
      code,
      explanation,
      testResults: runResult.results,
      totalRuntimeMs: runResult.totalRuntimeMs,
    });

    const prevCount = await ProjectEvaluation.countDocuments({ clientId, taskId });
    const feedbackSummary =
      evaluated.overallScore >= 80
        ? `Strong independent build (${evaluated.overallScore}%). Explanation alignment: ${evaluated.dimensions.explanationAlignment}%.`
        : `Overall ${evaluated.overallScore}%. Focus on correctness (${evaluated.dimensions.correctness}%), error handling (${evaluated.dimensions.errorHandling}%), and explanation clarity (${evaluated.dimensions.explanationAlignment}%).`;

    const saved = (
      await ProjectEvaluation.create({
        clientId,
        taskId,
        title: task.title,
        difficulty: task.difficulty,
        submissionCode: code.slice(0, 15000),
        explanation,
        iteration: prevCount + 1,
        testResults: runResult.results,
        dimensions: evaluated.dimensions,
        overallScore: evaluated.overallScore,
        complexityReport: evaluated.complexityReport,
        securityFindings: evaluated.securityFindings,
        understandingGaps: evaluated.understandingGaps,
        feedbackSummary,
      })
    ).toObject();

    const profile = await OnboardingProfile.findOne({ clientId });
    await applyEvaluationToProfiles({
      clientId,
      profile,
      track: 'development',
      competencyUpdates: {
        implementation: evaluated.dimensions.correctness,
        debugging: evaluated.dimensions.errorHandling,
        architecture: evaluated.dimensions.architecture,
        codeComprehension: evaluated.dimensions.explanationAlignment,
      },
      percent: evaluated.overallScore,
      weaknesses: [...evaluated.securityFindings, ...evaluated.understandingGaps].slice(0, 4),
      verifiedSkills: evaluated.overallScore >= 80 ? [task.title] : [],
      demonstratedSkills: evaluated.overallScore >= 60 ? ['Practical Implementation'] : [],
    });
    await cacheInvalidateClient(clientId);
    await emitNotification({
      clientId,
      type: 'assessment_complete',
      dedupeKey: `prj_eval:${saved._id}`,
      priority: 'normal',
      title: `Project evaluated — ${task.title} (${saved.overallScore}%)`,
      body: `Iteration ${saved.iteration} (${task.difficulty}) scored across 8 engineering dimensions.`,
      actionLabel: 'View breakdown',
      actionPath: '/analytics',
      preferences: resolvePreferences(profile),
    }).catch(() => {});

    res.status(201).json({ evaluation: saved });
  } catch (err) {
    console.error('POST /projects-eval/submit error:', err);
    res.status(500).json({ error: 'Failed to evaluate project submission.' });
  }
});

// ---------- PROMPT 9: SYSTEM DESIGN & ARCHITECTURE ASSESSMENTS ----------

router.get('/system-design/:clientId', async (req, res) => {
  if (!ensureDb(res)) return;
  const clientId = sanitizeString(req.params.clientId, 120);
  const attempts = await SystemDesignAttempt.find({ clientId }).sort({ completedAt: -1 }).limit(12).lean();
  res.json({
    scenarios: SYSTEM_DESIGN_SCENARIOS,
    domains: DESIGN_DOMAINS.map((d) => d.label),
    attempts,
  });
});

router.post('/system-design/:clientId/submit', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const scenarioId = sanitizeString(req.body?.scenarioId, 80);
    const design = req.body?.design || {};
    const scenario = SYSTEM_DESIGN_SCENARIOS.find((s) => s.id === scenarioId);
    if (!scenario) { res.status(404).json({ error: 'Scenario not found.' }); return; }

    const evaluated = await evaluateSystemDesign({ scenario, design });
    const saved = (
      await SystemDesignAttempt.create({
        clientId,
        scenarioId,
        title: scenario.title,
        design: {
          requirements: sanitizeString(design.requirements, 2000),
          apiDesign: sanitizeString(design.apiDesign, 2000),
          dataAndIndexing: sanitizeString(design.dataAndIndexing, 2000),
          cachingAndQueues: sanitizeString(design.cachingAndQueues, 2000),
          scalingAndReliability: sanitizeString(design.scalingAndReliability, 2000),
          authAndObservability: sanitizeString(design.authAndObservability, 2000),
          tradeoffs: sanitizeString(design.tradeoffs, 2000),
        },
        ...evaluated,
      })
    ).toObject();

    const profile = await OnboardingProfile.findOne({ clientId });
    await applyEvaluationToProfiles({
      clientId,
      profile,
      track: 'development',
      competencyUpdates: {
        architecture: evaluated.overallScore,
        conceptual: evaluated.scores.tradeoffs,
      },
      percent: evaluated.overallScore,
      weaknesses: evaluated.missingDomains.slice(0, 3).map((d) => `System design gap: ${d}`),
      demonstratedSkills: evaluated.overallScore >= 70 ? ['System Architecture'] : [],
    });
    await cacheInvalidateClient(clientId);
    await emitNotification({
      clientId,
      type: 'assessment_complete',
      dedupeKey: `sd_eval:${saved._id}`,
      priority: 'normal',
      title: `System design evaluated — ${scenario.title} (${evaluated.overallScore}%)`,
      body: `Covered ${evaluated.coveredDomains.length}/14 architecture domains with ${evaluated.followUpQuestions.length} follow-up prompt(s).`,
      actionLabel: 'View analytics',
      actionPath: '/analytics',
      preferences: resolvePreferences(profile),
    }).catch(() => {});

    res.status(201).json({ attempt: saved });
  } catch (err) {
    console.error('POST /system-design/submit error:', err);
    res.status(500).json({ error: 'Failed to evaluate architecture design.' });
  }
});

export default router;
