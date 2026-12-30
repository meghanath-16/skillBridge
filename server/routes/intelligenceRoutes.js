import crypto from 'node:crypto';
import { Router } from 'express';
import { apiLimiter } from '../middleware/rateLimiters.js';
import mongoose from 'mongoose';
import { OnboardingProfile } from '../models/OnboardingProfile.js';
import { RepositoryAnalysis } from '../models/RepositoryAnalysis.js';
import { CompetencyProfile } from '../models/CompetencyProfile.js';
import { EvaluationSession } from '../models/EvaluationSession.js';
import { AssessmentAttempt } from '../models/AssessmentAttempt.js';
import { encryptSecret } from '../services/cryptoVault.js';
import { dispatchRepoAnalysis } from '../services/analysisQueue.js';
import { fetchGitHubEvidence, fetchLeetCodeEvidence } from '../services/evidenceSources.js';
import { normalizeRepoFullName } from '../services/githubIntelligence.js';
import {
  generateTenQuestionRepoTest,
  gradeTenQuestionRepoTest,
} from '../services/githubRepoTest.js';
import { applyEvaluationToProfiles } from '../services/competencyService.js';
import { emitNotification, resolvePreferences } from '../services/notificationService.js';
import {
  buildLinkedInStatus,
  buildUnifiedTechnicalProfile,
  fetchHackerRankProfile,
  fetchKaggleProfile,
} from '../services/profileIntegrations.js';
import { syncDetectedSkillsIntoEvidence } from '../services/competencyService.js';
import { cacheInvalidateClient } from '../services/redisClient.js';
import { sanitizeString } from '../validation/validateOnboarding.js';

const router = Router();
router.use(apiLimiter);

function ensureDb(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      error: 'MongoDB is not connected right now.',
      code: 'DB_UNAVAILABLE',
    });
    return false;
  }
  return true;
}

// ---------- PROMPT 2: DEEP GITHUB REPOSITORY INTELLIGENCE ----------

// Store GitHub OAuth / PAT encrypted at rest (never returned to client!)
router.post('/intelligence/:clientId/github/token', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const profile = await OnboardingProfile.findOne({ clientId });
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    profile.github = profile.github || {};
    profile.github.encryptedToken = token ? encryptSecret(token) : '';
    profile.github.tokenConnected = Boolean(token);
    profile.markModified('github');
    await profile.save();

    res.json({
      tokenConnected: profile.github.tokenConnected,
      note: token
        ? 'GitHub token encrypted with AES-256-GCM and stored securely.'
        : 'Stored GitHub token removed.',
    });
  } catch (err) {
    console.error('POST github/token error:', err);
    res.status(500).json({ error: 'Failed to update GitHub token.' });
  }
});

// List all stored deep repository analyses
router.get('/intelligence/:clientId/repositories', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const profile = await OnboardingProfile.findOne({ clientId }).lean();
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    const analyses = await RepositoryAnalysis.find({ clientId })
      .sort({ analyzedAt: -1 })
      .lean();

    res.json({
      githubUsername: profile.github?.username || '',
      tokenConnected: Boolean(profile.github?.tokenConnected),
      availableRepos: (profile.github?.repositories || []).map((r) => ({
        name: r.name,
        fullName: r.fullName,
        description: r.description,
        language: r.language,
        htmlUrl: r.htmlUrl,
        stars: r.stars,
      })),
      analyses,
    });
  } catch (err) {
    console.error('GET /intelligence/repositories error:', err);
    res.status(500).json({ error: 'Failed to fetch repository analyses.' });
  }
});

// Initiate incremental deep analysis for a selected repository (BullMQ if Redis live, inline otherwise)
router.post('/intelligence/:clientId/repositories/analyze', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const repoFullName = normalizeRepoFullName(sanitizeString(req.body?.repoFullName, 240));
    if (!/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(repoFullName)) {
      res.status(400).json({ error: 'Provide a valid repository name (owner/repo) or GitHub repository URL.' });
      return;
    }

    const result = await dispatchRepoAnalysis({ clientId, repoFullName });
    res.status(result.mode === 'bullmq_queued' ? 202 : 200).json(result);
  } catch (err) {
    console.error('POST /intelligence/analyze error:', err);
    res.status(400).json({ error: err.message || 'Repository analysis failed.' });
  }
});

// Generate a curated 10-question mixed (MCQ + written text) test grounded in a analyzed GitHub repository
router.post('/intelligence/:clientId/repositories/test/generate', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const repoFullName = normalizeRepoFullName(sanitizeString(req.body?.repoFullName, 240));
    const repoAnalysis = repoFullName
      ? await RepositoryAnalysis.findOne({ clientId, repoFullName }).lean()
      : await RepositoryAnalysis.findOne({ clientId }).sort({ analyzedAt: -1 }).lean();

    if (!repoAnalysis) {
      res.status(404).json({ error: 'Analyze a GitHub repository first to generate your 10-question project test.' });
      return;
    }

    const generated = await generateTenQuestionRepoTest({ repoAnalysis });
    const sessionId = `rt_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;
    const publicQuestions = generated.questions.map(
      ({ correctOptionId, sampleAnswer, rubricKeywords, explanation, ...pub }) => pub,
    );

    await EvaluationSession.create({
      sessionId,
      clientId,
      track: 'knowledge',
      difficulty: 'intermediate',
      title: generated.title,
      aiSource: generated.aiSource === 'gemini' ? 'gemini' : 'source_analyzer',
      status: 'active',
      canonical: generated,
      publicPayload: { ...generated, questions: publicQuestions },
    });

    res.status(201).json({
      sessionId,
      repoFullName: generated.repoFullName,
      title: generated.title,
      questions: publicQuestions,
    });
  } catch (err) {
    console.error('POST /repositories/test/generate error:', err);
    res.status(500).json({ error: 'Could not generate your 10-question project test.' });
  }
});

// Grade all 10 mixed questions & pinpoint exact weak areas
router.post('/intelligence/:clientId/repositories/test/submit', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const sessionId = sanitizeString(req.body?.sessionId, 80);
    const session = await EvaluationSession.findOne({ sessionId, clientId });
    if (!session) {
      res.status(404).json({ error: 'Test session not found.' });
      return;
    }

    const graded = await gradeTenQuestionRepoTest({
      test: session.canonical,
      answers: req.body?.answers || {},
    });

    const savedAttempt = (
      await AssessmentAttempt.create({
        clientId,
        sessionId,
        assessmentId: sessionId,
        track: 'knowledge',
        difficulty: session.difficulty,
        title: session.title,
        score: graded.score,
        total: graded.total,
        percent: graded.percent,
        isBigTest: true,
        aiSource: session.aiSource,
        results: graded.results,
        weaknesses: graded.weaknesses,
        feedbackSummary: graded.feedbackSummary,
        completedAt: new Date(),
      })
    ).toObject();

    session.status = 'submitted';
    await session.save();

    const profile = await OnboardingProfile.findOne({ clientId });
    await applyEvaluationToProfiles({
      clientId,
      profile,
      track: 'knowledge',
      competencyUpdates: {
        conceptual: graded.percent,
        codeComprehension: graded.percent,
      },
      percent: graded.percent,
      weaknesses: graded.weaknesses.slice(0, 4),
      demonstratedSkills: graded.results.filter((r) => r.correct).map((r) => r.skill),
      verifiedSkills: graded.percent >= 80 ? [session.canonical.repoFullName] : [],
    });
    await cacheInvalidateClient(clientId);

    await emitNotification({
      clientId,
      type: 'assessment_complete',
      dedupeKey: `repo_test:${savedAttempt._id}`,
      priority: 'normal',
      title: `10-Question Project Test scored ${graded.percent}%`,
      body: `${graded.score}/10 passed · ${graded.specificWeakPoints.length} specific area(s) to improve.`,
      actionLabel: 'View GitHub Studio',
      actionPath: '/github',
      preferences: resolvePreferences(profile),
    }).catch(() => {});

    res.status(201).json({
      attempt: savedAttempt,
      dimensionScores: graded.dimensionScores,
      specificWeakPoints: graded.specificWeakPoints,
    });
  } catch (err) {
    console.error('POST /repositories/test/submit error:', err);
    res.status(500).json({ error: 'Failed to grade your project test.' });
  }
});

// ---------- PROMPT 3: PROFESSIONAL PROFILE INTEGRATIONS (5 PLATFORMS) ----------

router.get('/integrations/:clientId/unified', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const profile = await OnboardingProfile.findOne({ clientId }).lean();
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    const analyses = await RepositoryAnalysis.find({ clientId }).lean();
    const competencyProfile = await CompetencyProfile.findOne({ clientId }).lean();
    const unified = buildUnifiedTechnicalProfile(profile, analyses, competencyProfile);

    res.json({
      unified,
      tokenConnected: Boolean(profile.github?.tokenConnected),
      platformConnections: profile.platformConnections || {},
      github: {
        username: profile.github?.username || '',
        publicReposCount: profile.github?.repositories?.length || 0,
        detectedLanguages: profile.github?.detectedLanguages || [],
        lastSyncedAt: profile.github?.lastSyncedAt || null,
      },
      leetcode: profile.leetcode || {},
    });
  } catch (err) {
    console.error('GET /integrations/unified error:', err);
    res.status(500).json({ error: 'Failed to build unified technical profile.' });
  }
});

router.post('/integrations/:clientId/github', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const profile = await OnboardingProfile.findOne({ clientId }).select('+github.encryptedToken');
    if (!profile) { res.status(404).json({ error: 'Profile not found.' }); return; }

    const keepToken = profile.github?.encryptedToken || '';
    const gh = await fetchGitHubEvidence(req.body?.username, keepToken);
    const keepFlag = Boolean(profile.github?.tokenConnected);
    profile.github = {
      ...gh,
      encryptedToken: keepToken,
      tokenConnected: keepFlag,
      publicReposCount: gh.repositories.length,
    };
    syncDetectedSkillsIntoEvidence(profile, gh.detectedLanguages, `GitHub @${gh.username}`);
    profile.markModified('github');
    profile.markModified('evidenceSkills');
    await profile.save();
    await cacheInvalidateClient(clientId);

    res.json({ github: { username: gh.username, repositories: gh.repositories, detectedLanguages: gh.detectedLanguages, lastSyncedAt: gh.lastSyncedAt } });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/integrations/:clientId/leetcode', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const profile = await OnboardingProfile.findOne({ clientId });
    if (!profile) { res.status(404).json({ error: 'Profile not found.' }); return; }

    const lc = await fetchLeetCodeEvidence(req.body?.username);
    profile.leetcode = lc;
    profile.markModified('leetcode');
    await profile.save();
    await cacheInvalidateClient(clientId);
    res.json({ leetcode: lc });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/integrations/:clientId/linkedin', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const profile = await OnboardingProfile.findOne({ clientId });
    if (!profile) { res.status(404).json({ error: 'Profile not found.' }); return; }

    const claimedSkills = Array.isArray(req.body?.claimedSkills)
      ? req.body.claimedSkills.map((s) => sanitizeString(s, 60)).filter(Boolean).slice(0, 25)
      : String(req.body?.claimedSkillsText || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 25);

    const linkedInData = buildLinkedInStatus({
      profileUrl: sanitizeString(req.body?.profileUrl, 240),
      headline: sanitizeString(req.body?.headline, 180),
      experience: Array.isArray(req.body?.experience) ? req.body.experience.slice(0, 8) : [],
      education: Array.isArray(req.body?.education) ? req.body.education.slice(0, 5) : [],
      claimedSkills,
    });

    profile.platformConnections = profile.platformConnections || {};
    profile.platformConnections.linkedin = linkedInData;
    syncDetectedSkillsIntoEvidence(profile, claimedSkills, 'LinkedIn (manual)');
    profile.markModified('platformConnections');
    profile.markModified('evidenceSkills');
    await profile.save();
    await cacheInvalidateClient(clientId);

    res.json({ linkedin: linkedInData });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/integrations/:clientId/hackerrank', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const profile = await OnboardingProfile.findOne({ clientId });
    if (!profile) { res.status(404).json({ error: 'Profile not found.' }); return; }

    const result = await fetchHackerRankProfile(req.body?.username);
    if (Array.isArray(req.body?.manualBadges) && req.body.manualBadges.length > 0) {
      result.badges = req.body.manualBadges.slice(0, 12);
      result.verifiedSkills = [...new Set([...result.verifiedSkills, ...result.badges.map((b) => b.name)])];
      result.status = 'manual';
    }
    profile.platformConnections = profile.platformConnections || {};
    profile.platformConnections.hackerrank = result;
    syncDetectedSkillsIntoEvidence(profile, result.verifiedSkills, `HackerRank @${result.username}`);
    profile.markModified('platformConnections');
    profile.markModified('evidenceSkills');
    await profile.save();
    await cacheInvalidateClient(clientId);

    res.json({ hackerrank: result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/integrations/:clientId/kaggle', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const profile = await OnboardingProfile.findOne({ clientId });
    if (!profile) { res.status(404).json({ error: 'Profile not found.' }); return; }

    const result = await fetchKaggleProfile(req.body?.username);
    if (Array.isArray(req.body?.manualWork) && req.body.manualWork.length > 0) {
      result.highlightedWork = req.body.manualWork.slice(0, 10);
      result.status = 'manual';
    }
    profile.platformConnections = profile.platformConnections || {};
    profile.platformConnections.kaggle = result;
    profile.markModified('platformConnections');
    await profile.save();
    await cacheInvalidateClient(clientId);

    res.json({ kaggle: result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/integrations/:clientId/:platform', async (req, res) => {
  if (!ensureDb(res)) return;
  const clientId = sanitizeString(req.params.clientId, 120);
  const platform = req.params.platform;
  const profile = await OnboardingProfile.findOne({ clientId });
  if (!profile) { res.status(404).json({ error: 'Profile not found.' }); return; }

  if (platform === 'github') {
    profile.github = { username: '', encryptedToken: '', tokenConnected: false, detectedLanguages: [], repositories: [] };
  } else if (platform === 'leetcode') {
    profile.leetcode = { username: '', totalSolved: 0, easySolved: 0, mediumSolved: 0, hardSolved: 0, strongTopics: [], weakTopics: [] };
  } else if (['linkedin', 'hackerrank', 'kaggle'].includes(platform)) {
    profile.platformConnections = profile.platformConnections || {};
    profile.platformConnections[platform] = { status: 'disconnected', lastSyncedAt: null };
    profile.markModified('platformConnections');
  }
  await profile.save();
  await cacheInvalidateClient(clientId);
  res.json({ disconnected: platform });
});

export default router;
