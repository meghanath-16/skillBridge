import crypto from 'node:crypto';
import { Router } from 'express';
import { apiLimiter } from '../middleware/rateLimiters.js';
import mongoose from 'mongoose';
import { OnboardingProfile } from '../models/OnboardingProfile.js';
import { AssessmentAttempt } from '../models/AssessmentAttempt.js';
import { EvaluationSession } from '../models/EvaluationSession.js';
import { CareerJourney } from '../models/CareerJourney.js';
import { RepositoryAnalysis } from '../models/RepositoryAnalysis.js';
import {
  buildBigMasteryTest,
  evaluateDiagnosticGate,
  inferProjectComplexityLevel,
} from '../services/diagnosticGate.js';
import {
  extractMaterialTopics,
  fetchGitHubEvidence,
  fetchLeetCodeEvidence,
} from '../services/evidenceSources.js';
import {
  buildAlgorithmAssessment,
  buildDevelopmentAssessment,
  buildKnowledgeAssessment,
  selectAdaptiveDifficulty,
} from '../services/evaluationEngine.js';
import {
  analyzeCodeMetrics,
  runCodeInIsolatedSandbox,
} from '../services/sandboxRunner.js';
import {
  applyEvaluationToProfiles,
  getOrCreateCompetencyProfile,
  syncDetectedSkillsIntoEvidence,
} from '../services/competencyService.js';
import {
  enrichConceptualFeedbackWithGemini,
  reviewSubmissionWithGemini,
} from '../services/geminiService.js';
import { cacheInvalidateClient } from '../services/redisClient.js';
import { emitNotification, resolvePreferences } from '../services/notificationService.js';
import { sanitizeString } from '../validation/validateOnboarding.js';

const router = Router();
router.use(apiLimiter);

function ensureDb(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      error: 'MongoDB is not connected right now. Start MongoDB to persist evidence-based evaluations.',
      code: 'DB_UNAVAILABLE',
    });
    return false;
  }
  return true;
}

// Unified Evaluation Overview (6 competencies, 3-tier skills, connected sources, adaptive difficulty, history)
router.get('/evaluation/:clientId/overview', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const profile = await OnboardingProfile.findOne({ clientId });
    if (!profile) {
      res.status(404).json({ error: 'Complete onboarding first to unlock evaluations.' });
      return;
    }

    // Ensure onboarding skills appear as 'detected' without wiping higher tiers
    syncDetectedSkillsIntoEvidence(
      profile,
      (profile.skills || []).map((s) => s.name),
      'Onboarding profile',
    );
    profile.markModified('evidenceSkills');
    await profile.save();

    const competencyProfile = await getOrCreateCompetencyProfile(clientId);
    const attempts = await AssessmentAttempt.find({ clientId })
      .sort({ completedAt: -1 })
      .limit(20)
      .lean();
    const repoAnalyses = await RepositoryAnalysis.find({ clientId }).lean();
    const projectComplexityLevel = inferProjectComplexityLevel({ profile, repoAnalyses });
    const latestDiagnosticOutcome = attempts.find((a) => a.diagnosticOutcome)?.diagnosticOutcome || null;

    const recommendedDifficulty = {
      knowledge: projectComplexityLevel.difficulty,
      algorithm: selectAdaptiveDifficulty({ track: 'algorithm', profile, competencyProfile }),
      development: selectAdaptiveDifficulty({ track: 'development', profile, competencyProfile }),
    };

    res.json({
      userName: profile.name || '',
      github: profile.github || { username: '', repositories: [], detectedLanguages: [] },
      leetcode: profile.leetcode || { username: '', totalSolved: 0, easySolved: 0, mediumSolved: 0, hardSolved: 0 },
      learningMaterials: profile.learningMaterials || [],
      evidenceSkills: profile.evidenceSkills || [],
      competencyProfile: competencyProfile.toObject(),
      recommendedDifficulty,
      projectComplexityLevel,
      latestDiagnosticOutcome,
      attempts,
      persistedIn: 'mongodb',
    });
  } catch (err) {
    console.error('GET /evaluation/overview error:', err);
    res.status(500).json({ error: 'Failed to load evaluation overview.' });
  }
});

// Connect & ingest real GitHub repositories + code excerpts
router.post('/evaluation/:clientId/sources/github', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const profile = await OnboardingProfile.findOne({ clientId }).select('+github.encryptedToken');
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const keepToken = profile.github?.encryptedToken || '';
    const githubData = await fetchGitHubEvidence(req.body?.username, keepToken);
    const keepFlag = Boolean(profile.github?.tokenConnected);
    profile.github = {
      ...githubData,
      encryptedToken: keepToken,
      tokenConnected: keepFlag,
      publicReposCount: githubData.repositories.length,
    };
    syncDetectedSkillsIntoEvidence(profile, githubData.detectedLanguages, `GitHub @${githubData.username}`);
    profile.markModified('github');
    profile.markModified('evidenceSkills');
    await profile.save();
    await cacheInvalidateClient(clientId);

    const safeGithub = profile.github.toObject ? profile.github.toObject() : { ...profile.github };
    delete safeGithub.encryptedToken;
    res.json({
      github: safeGithub,
      evidenceSkills: profile.evidenceSkills,
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Unable to connect GitHub.' });
  }
});

// Connect & ingest real LeetCode GraphQL stats
router.post('/evaluation/:clientId/sources/leetcode', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const profile = await OnboardingProfile.findOne({ clientId });
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const lcData = await fetchLeetCodeEvidence(req.body?.username);
    profile.leetcode = lcData;
    profile.markModified('leetcode');
    await profile.save();

    res.json({ leetcode: profile.leetcode });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Unable to connect LeetCode.' });
  }
});

// Upload / paste learning material (persisted in MongoDB)
router.post('/evaluation/:clientId/sources/materials', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const title = sanitizeString(req.body?.title, 160);
    const filename = sanitizeString(req.body?.filename, 160);
    const content = sanitizeString(req.body?.content, 12000);

    if (!title || content.length < 30) {
      res.status(400).json({ error: 'Provide a title and at least a short paragraph of study material.' });
      return;
    }

    const profile = await OnboardingProfile.findOne({ clientId });
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const detectedTopics = extractMaterialTopics(content);
    const entry = {
      id: `mat_${Date.now()}`,
      title,
      filename,
      content,
      detectedTopics,
      uploadedAt: new Date(),
    };
    profile.learningMaterials = [entry, ...(profile.learningMaterials || [])].slice(0, 12);
    syncDetectedSkillsIntoEvidence(profile, detectedTopics, `Material: ${title}`);
    profile.markModified('learningMaterials');
    profile.markModified('evidenceSkills');
    await profile.save();

    res.status(201).json({ learningMaterials: profile.learningMaterials, evidenceSkills: profile.evidenceSkills });
  } catch (err) {
    console.error('POST learning material error:', err);
    res.status(500).json({ error: 'Failed to save learning material.' });
  }
});

router.delete('/evaluation/:clientId/sources/materials/:materialId', async (req, res) => {
  if (!ensureDb(res)) return;
  const clientId = sanitizeString(req.params.clientId, 120);
  const materialId = sanitizeString(req.params.materialId, 80);
  const profile = await OnboardingProfile.findOne({ clientId });
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  profile.learningMaterials = (profile.learningMaterials || []).filter((m) => m.id !== materialId);
  profile.markModified('learningMaterials');
  await profile.save();
  res.json({ learningMaterials: profile.learningMaterials });
});

// Generate a tamper-proof EvaluationSession in MongoDB for Knowledge, Algorithm, or Development
router.post('/evaluation/:clientId/generate', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const track = ['knowledge', 'algorithm', 'development'].includes(req.body?.track)
      ? req.body.track
      : 'knowledge';

    const profile = await OnboardingProfile.findOne({ clientId }).lean();
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const competencyProfile = await getOrCreateCompetencyProfile(clientId);
    const repoAnalyses = track === 'knowledge'
      ? await RepositoryAnalysis.find({ clientId }).lean()
      : [];
    const projectLevel = track === 'knowledge'
      ? inferProjectComplexityLevel({ profile, repoAnalyses })
      : null;
    const difficulty = ['foundational', 'intermediate', 'advanced'].includes(req.body?.difficultyOverride)
      ? req.body.difficultyOverride
      : track === 'knowledge'
        ? projectLevel.difficulty
        : selectAdaptiveDifficulty({ track, profile, competencyProfile });

    let canonical;
    let publicPayload;

    if (track === 'knowledge') {
      canonical = await buildKnowledgeAssessment({ profile, difficulty });
      // Strip correctOptionId & sampleAnswer from client view
      publicPayload = {
        ...canonical,
        questions: canonical.questions.map(({ correctOptionId, sampleAnswer, explanation, ...pub }) => pub),
      };
    } else if (track === 'algorithm') {
      canonical = buildAlgorithmAssessment({ profile, difficulty });
      // Expose visible tests only (hide edge-case expected values until submission)
      publicPayload = {
        ...canonical,
        problem: {
          ...canonical.problem,
          visibleTests: canonical.problem.tests
            .filter((t) => !t.isEdgeCase)
            .map((t) => ({ name: t.name, input: t.displayInput, expected: t.expected })),
          totalTestCount: canonical.problem.tests.length,
          edgeCaseCount: canonical.problem.tests.filter((t) => t.isEdgeCase).length,
        },
      };
      delete publicPayload.problem.tests;
    } else {
      canonical = buildDevelopmentAssessment({ profile, difficulty });
      publicPayload = {
        ...canonical,
        task: {
          ...canonical.task,
          visibleTests: canonical.task.tests
            .filter((t) => !t.isEdgeCase)
            .map((t) => ({ name: t.name, input: t.displayInput, expected: t.expectError ? t.expectedDescription : t.expected })),
          totalTestCount: canonical.task.tests.length,
          edgeCaseCount: canonical.task.tests.filter((t) => t.isEdgeCase).length,
        },
      };
      delete publicPayload.task.tests;
    }

    const sessionId = `ev_${crypto.randomUUID().slice(0, 12)}`;
    await EvaluationSession.create({
      sessionId,
      clientId,
      track,
      difficulty,
      title: canonical.title,
      aiSource: canonical.aiSource,
      status: 'active',
      sourceRefs: canonical.sourceRefs || [],
      canonical,
      publicPayload,
    });

    res.status(201).json({
      sessionId,
      track,
      difficulty,
      aiSource: canonical.aiSource,
      projectLevelNote: projectLevel?.reason || '',
      payload: publicPayload,
    });
  } catch (err) {
    console.error('POST /evaluation/generate error:', err);
    res.status(500).json({ error: 'Unable to generate evaluation session.' });
  }
});

// Generate a comprehensive 8-question Big Mastery Test on topics answered correctly (<70% gate flow)
router.post('/evaluation/:clientId/generate-big-test', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const profile = await OnboardingProfile.findOne({ clientId }).lean();
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const repoAnalyses = await RepositoryAnalysis.find({ clientId }).lean();
    const projectLevel = inferProjectComplexityLevel({ profile, repoAnalyses });
    const difficulty = ['foundational', 'intermediate', 'advanced'].includes(req.body?.difficultyOverride)
      ? req.body.difficultyOverride
      : projectLevel.difficulty;

    let topics = Array.isArray(req.body?.topics)
      ? req.body.topics.map((t) => sanitizeString(t, 60)).filter(Boolean).slice(0, 6)
      : [];
    if (topics.length === 0) {
      const latest = await AssessmentAttempt.findOne({ clientId, track: 'knowledge' })
        .sort({ completedAt: -1 })
        .lean();
      topics = latest?.diagnosticOutcome?.bigTestTopics || [];
    }

    const canonical = await buildBigMasteryTest({
      masteredTopics: topics,
      profile,
      repoAnalyses,
      difficulty,
    });
    const publicPayload = {
      ...canonical,
      questions: canonical.questions.map(({ correctOptionId, sampleAnswer, explanation, ...pub }) => pub),
    };

    const sessionId = `bt_${crypto.randomUUID().slice(0, 12)}`;
    await EvaluationSession.create({
      sessionId,
      clientId,
      track: 'knowledge',
      difficulty,
      title: canonical.title,
      aiSource: canonical.aiSource,
      status: 'active',
      sourceRefs: canonical.sourceRefs || [],
      canonical,
      publicPayload,
    });

    res.status(201).json({
      sessionId,
      track: 'knowledge',
      isBigTest: true,
      difficulty,
      aiSource: canonical.aiSource,
      payload: publicPayload,
    });
  } catch (err) {
    console.error('POST /evaluation/generate-big-test error:', err);
    res.status(500).json({ error: 'Unable to generate Big Mastery Test.' });
  }
});

// Live isolated sandbox run (non-final) for visible test cases inside Algorithm & Development IDEs
router.post('/evaluation/:clientId/run-tests', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const sessionId = sanitizeString(req.body?.sessionId, 80);
    const code = typeof req.body?.code === 'string' ? req.body.code : '';

    const session = await EvaluationSession.findOne({ sessionId, clientId }).lean();
    if (!session) {
      res.status(404).json({ error: 'Active session not found.' });
      return;
    }

    const targetObj = session.track === 'algorithm' ? session.canonical.problem : session.canonical.task;
    const visibleTests = targetObj.tests.filter((t) => !t.isEdgeCase);

    const runResult = await runCodeInIsolatedSandbox({
      code,
      entryName: targetObj.entryName,
      tests: visibleTests,
    });

    const metrics = analyzeCodeMetrics(code, runResult.results, runResult.totalRuntimeMs);
    res.json({
      ...runResult,
      complexityReport: metrics.complexityReport,
    });
  } catch (err) {
    console.error('POST /evaluation/run-tests error:', err);
    res.status(500).json({ error: 'Sandbox execution failed.' });
  }
});

// Final submission & unified competency/evidence evaluation
router.post('/evaluation/:clientId/submit', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const sessionId = sanitizeString(req.body?.sessionId, 80);

    const session = await EvaluationSession.findOne({ sessionId, clientId });
    if (!session) {
      res.status(404).json({ error: 'Evaluation session not found.' });
      return;
    }

    const profile = await OnboardingProfile.findOne({ clientId });
    const now = new Date();
    let attemptDoc;
    let competencyUpdates = {
      conceptual: null,
      codeComprehension: null,
      dsa: null,
      implementation: null,
      debugging: null,
      architecture: null,
    };
    let weaknesses = [];
    let demonstratedSkills = [];
    let verifiedSkills = [];

    if (session.track === 'knowledge') {
      const answers = req.body?.answers || {};
      const questions = session.canonical.questions || [];
      const results = [];
      const bucketTotals = {};
      let correctCount = 0;

      for (const q of questions) {
        const raw = answers[q.id];
        let correct = false;
        let feedback = q.explanation || '';

        if (q.type === 'conceptual') {
          const text = typeof raw === 'string' ? raw.trim() : '';
          const aiCheck = text.length >= 15
            ? await enrichConceptualFeedbackWithGemini(q.prompt, text, q.sampleAnswer || '')
            : null;
          if (aiCheck) {
            correct = Boolean(aiCheck.correct);
            feedback = aiCheck.feedback;
          } else {
            const lower = text.toLowerCase();
            const hits = (q.rubricHints || ['trade-off', 'invalid', 'stale', 'cache', 'latency', 'error']).filter((h) =>
              lower.includes(h.toLowerCase().split(' ')[0]),
            ).length;
            correct = text.length >= 35 && hits >= 2;
            feedback = correct
              ? `Strong conceptual reasoning. ${q.explanation}`
              : `Revisit this trade-off. Reference: ${q.sampleAnswer || q.explanation}`;
          }
        } else {
          correct = raw === q.correctOptionId;
          feedback = correct ? `Accurate. ${q.explanation}` : `Not quite. ${q.explanation}`;
        }

        if (correct) {
          correctCount += 1;
          if (q.skill) demonstratedSkills.push(q.skill);
        } else {
          weaknesses.push(`${q.skill || q.type} (${q.type.replace('_', ' ')})`);
        }

        const cKey = q.competency || 'conceptual';
        if (!bucketTotals[cKey]) bucketTotals[cKey] = { correct: 0, total: 0 };
        bucketTotals[cKey].total += 1;
        if (correct) bucketTotals[cKey].correct += 1;

        results.push({
          questionId: q.id,
          type: q.type,
          skill: q.skill,
          correct,
          feedback,
          sourceRef: q.sourceRef,
        });
      }

      for (const [k, stat] of Object.entries(bucketTotals)) {
        competencyUpdates[k] = Math.round((stat.correct / stat.total) * 100);
      }

      const percent = Math.round((correctCount / Math.max(1, questions.length)) * 100);
      const isBigTest = Boolean(session.canonical?.isBigTest);
      const targetRole = profile?.idealFuture?.targetRoles?.[0] || profile?.goal || '';
      const diagnosticOutcome = isBigTest
        ? null
        : evaluateDiagnosticGate({ results, percent, targetRole });

      attemptDoc = {
        clientId,
        sessionId,
        assessmentId: session.sessionId,
        track: 'knowledge',
        difficulty: session.difficulty,
        title: session.title,
        score: correctCount,
        total: questions.length,
        percent,
        isBigTest,
        diagnosticOutcome,
        aiSource: session.aiSource,
        sourceRefs: session.sourceRefs,
        competencyScores: competencyUpdates,
        breakdownByType: results.reduce((acc, r) => {
          if (!acc[r.type]) acc[r.type] = { correct: 0, total: 0 };
          acc[r.type].total += 1;
          if (r.correct) acc[r.type].correct += 1;
          return acc;
        }, {}),
        results,
        weaknesses,
        feedbackSummary: diagnosticOutcome
          ? diagnosticOutcome.summaryMessage
          : percent >= 70
            ? `Strong command on the Big Mastery Test (${percent}%).`
            : `Completed Big Mastery Test (${percent}%). Focus next on missed concepts below.`,
        completedAt: now,
      };
    } else {
      // Algorithm OR Development track — real isolated execution!
      const code = typeof req.body?.code === 'string' ? req.body.code : '';
      const targetObj = session.track === 'algorithm' ? session.canonical.problem : session.canonical.task;

      const runResult = await runCodeInIsolatedSandbox({
        code,
        entryName: targetObj.entryName,
        tests: targetObj.tests,
      });

      const metrics = analyzeCodeMetrics(code, runResult.results, runResult.totalRuntimeMs);
      const passedCount = runResult.results.filter((t) => t.passed).length;
      const totalTests = targetObj.tests.length;
      const percent = Math.round((passedCount / Math.max(1, totalTests)) * 100);

      const aiReview = await reviewSubmissionWithGemini({
        track: session.track,
        taskTitle: session.title,
        code,
        testSummary: { passedCount, totalTests, complexity: metrics.complexityReport.estimatedTime },
        staticNotes: metrics.complexityReport.notes,
      });

      if (session.track === 'algorithm') {
        competencyUpdates.dsa = percent;
        competencyUpdates.codeComprehension = Math.round(percent * 0.6 + metrics.codeQuality * 0.4);
        if (percent >= 80) demonstratedSkills.push(targetObj.topic || 'DSA');
        else weaknesses.push(`${targetObj.topic} (${passedCount}/${totalTests} tests passed)`);
      } else {
        competencyUpdates.implementation = percent;
        competencyUpdates.debugging = metrics.errorHandling;
        competencyUpdates.architecture = Math.round(metrics.codeQuality * 0.5 + metrics.independentImplementation * 0.5);
        if (percent === 100 && metrics.independentImplementation >= 75) {
          verifiedSkills.push(...(targetObj.matchTech || []).slice(0, 2));
        } else if (percent >= 60) {
          demonstratedSkills.push(...(targetObj.matchTech || []).slice(0, 2));
        }
        if (metrics.errorHandling < 70) weaknesses.push('Defensive error handling on edge/invalid inputs');
        if (percent < 100) weaknesses.push(`Failing automated test cases (${totalTests - passedCount} remaining)`);
      }

      if (aiReview?.weaknesses?.length) {
        weaknesses = [...new Set([...weaknesses, ...aiReview.weaknesses])].slice(0, 5);
      }

      attemptDoc = {
        clientId,
        sessionId,
        assessmentId: targetObj.id,
        track: session.track,
        difficulty: session.difficulty,
        title: session.title,
        score: passedCount,
        total: totalTests,
        percent,
        aiSource: aiReview ? 'gemini' : 'deterministic',
        sourceRefs: session.sourceRefs,
        competencyScores: competencyUpdates,
        evaluationDimensions:
          session.track === 'development'
            ? {
                functionality: percent,
                errorHandling: metrics.errorHandling,
                codeQuality: metrics.codeQuality,
                independentImplementation: metrics.independentImplementation,
              }
            : {},
        complexityReport: metrics.complexityReport,
        submissionCode: code.slice(0, 12000),
        testResults: runResult.results,
        weaknesses,
        feedbackSummary:
          aiReview?.feedbackSummary ||
          (percent === 100
            ? `Passed all ${totalTests} automated checks in ${runResult.totalRuntimeMs}ms (${metrics.complexityReport.estimatedTime} time, ${metrics.complexityReport.estimatedSpace} space).`
            : `Passed ${passedCount}/${totalTests} checks including edge cases. ${metrics.complexityReport.notes}`),
        completedAt: now,
      };
    }

    const savedAttempt = (await AssessmentAttempt.create(attemptDoc)).toObject();
    session.status = 'submitted';
    await session.save();

    const updatedCompetencies = await applyEvaluationToProfiles({
      clientId,
      profile,
      track: session.track,
      competencyUpdates,
      percent: savedAttempt.percent,
      weaknesses,
      demonstratedSkills,
      verifiedSkills,
    });

    const journey = await CareerJourney.findOne({ clientId });
    if (journey) {
      journey.achievements.unshift({
        id: `ach_eval_${now.getTime()}`,
        date: now,
        kind: 'assessment',
        title: `${session.track.toUpperCase()} evaluation — ${savedAttempt.title}`,
        detail: `${savedAttempt.score}/${savedAttempt.total} (${savedAttempt.percent}%) at ${session.difficulty} difficulty.`,
      });
      journey.markModified('achievements');
      await journey.save();
    }

    await cacheInvalidateClient(clientId);
    await emitNotification({
      clientId,
      type: 'assessment_complete',
      dedupeKey: `eval_done:${savedAttempt._id}`,
      priority: 'normal',
      title: `${session.track.toUpperCase()} evaluation scored ${savedAttempt.percent}%`,
      body: `${savedAttempt.title}: ${savedAttempt.score}/${savedAttempt.total} checks passed.`,
      actionLabel: 'View analytics',
      actionPath: '/analytics',
      preferences: resolvePreferences(profile),
    }).catch(() => {});

    res.status(201).json({
      attempt: savedAttempt,
      competencyProfile: updatedCompetencies,
      evidenceSkills: profile?.evidenceSkills || [],
    });
  } catch (err) {
    console.error('POST /evaluation/submit error:', err);
    res.status(500).json({ error: 'Unable to evaluate submission.' });
  }
});

export default router;
