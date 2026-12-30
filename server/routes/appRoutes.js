import { Router } from 'express';
import { apiLimiter } from '../middleware/rateLimiters.js';
import mongoose from 'mongoose';
import { OnboardingProfile } from '../models/OnboardingProfile.js';
import { CareerJourney } from '../models/CareerJourney.js';
import { AssessmentAttempt } from '../models/AssessmentAttempt.js';
import { JobMatchHistory } from '../models/JobMatchHistory.js';
import { CompetencyProfile } from '../models/CompetencyProfile.js';
import { ProjectEvaluation } from '../models/ProjectEvaluation.js';
import { SystemDesignAttempt } from '../models/SystemDesignAttempt.js';
import { RepositoryAnalysis } from '../models/RepositoryAnalysis.js';
import { VaultDocument } from '../models/VaultDocument.js';
import { buildPersonalAnalyticsPayload } from '../services/analyticsEngine.js';
import { emitNotification, resolvePreferences } from '../services/notificationService.js';
import {
  ASSESSMENT_SUITE,
  CAREER_CATALOG,
  LEARNING_MODULES,
  analyzeJobDescription,
  buildSkillAnalysis,
  gradeAssessment,
} from '../services/curriculumData.js';
import {
  generateCareerJourney,
} from '../services/journeyGenerator.js';
import {
  normalizeSkills,
  sanitizeString,
} from '../validation/validateOnboarding.js';
import {
  cacheGet,
  cacheInvalidateClient,
  cacheSet,
  getBackgroundJob,
  recordBackgroundJob,
} from '../services/redisClient.js';
import {
  analyzeResumeWithGemini,
  enhanceJobMatchWithGemini,
  enrichConceptualFeedbackWithGemini,
} from '../services/geminiService.js';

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

async function getProfileAndJourney(clientId) {
  const profile = await OnboardingProfile.findOne({ clientId });
  if (!profile) return { profile: null, journey: null };
  let journey = await CareerJourney.findOne({ clientId });
  if (!journey) {
    journey = await CareerJourney.create(generateCareerJourney(profile.toObject()));
  }
  return { profile, journey };
}

// 0. BACKGROUND JOB STATUS (Redis-backed queue tracker)
router.get('/jobs/:jobId', async (req, res) => {
  const job = await getBackgroundJob(sanitizeString(req.params.jobId, 80));
  if (!job) {
    res.status(404).json({ error: 'Job not found or expired.' });
    return;
  }
  res.json({ job });
});

// 0B. RESUME PROCESSING (Gemini AI + deterministic skill extractor + MongoDB persist)
router.post('/resume/:clientId/process', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const filename = sanitizeString(req.body?.filename, 160);
    const rawText = sanitizeString(req.body?.resumeText, 8000);
    if (rawText.length < 30) {
      res.status(400).json({ error: 'Paste at least a few lines of resume text to process.' });
      return;
    }

    const profile = await OnboardingProfile.findOne({ clientId });
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const jobId = `res_${Date.now()}`;
    await recordBackgroundJob(jobId, { status: 'processing', type: 'resume_processing', clientId });

    const targetCareer = profile.startingProfile?.horizonLabel || profile.idealFuture?.targetRoles?.[0] || 'Software Engineer';
    const aiResult = await analyzeResumeWithGemini(rawText, targetCareer);

    // Deterministic extraction fallback when GEMINI_API_KEY is unset
    const fallbackMatch = analyzeJobDescription({ text: rawText, roleTitle: targetCareer }, []);
    const extractedSkills = aiResult?.extractedSkills?.length
      ? normalizeSkills(aiResult.extractedSkills)
      : fallbackMatch.missingSkills.map((m) => ({ name: m.name, proficiency: 'working' }));

    const mergedMap = new Map((profile.skills || []).map((s) => [s.name.toLowerCase(), s]));
    for (const sk of extractedSkills) {
      if (!mergedMap.has(sk.name.toLowerCase())) {
        mergedMap.set(sk.name.toLowerCase(), sk);
      }
    }

    profile.skills = normalizeSkills(Array.from(mergedMap.values()));
    profile.resume = {
      filename: filename || profile.resume?.filename || 'resume-text.txt',
      summary: sanitizeString(aiResult?.summary || rawText.slice(0, 420), 2000),
      updatedAt: new Date(),
    };
    await profile.save();
    await cacheInvalidateClient(clientId);

    const jobResult = {
      status: 'completed',
      type: 'resume_processing',
      aiSource: aiResult ? 'gemini' : 'deterministic_fallback',
      extractedCount: extractedSkills.length,
      extractedSkills,
      summary: profile.resume.summary,
      strengthNotes: aiResult?.strengthNotes || [],
      focusSuggestions: aiResult?.focusSuggestions || [],
    };
    await recordBackgroundJob(jobId, jobResult);
    await emitNotification({
      clientId,
      type: 'analysis_complete',
      dedupeKey: `resume:${jobId}`,
      priority: 'normal',
      title: 'Resume analysis completed',
      body: `Extracted ${extractedSkills.length} skill signal${extractedSkills.length === 1 ? '' : 's'} into your profile.`,
      actionLabel: 'Review profile',
      actionPath: '/profile',
      preferences: resolvePreferences(profile),
    }).catch(() => {});

    res.json({
      jobId,
      ...jobResult,
      profile: profile.toObject(),
      persistedIn: 'mongodb',
    });
  } catch (err) {
    console.error('POST /resume/process error:', err);
    res.status(500).json({ error: 'Unable to process resume.' });
  }
});

// 1. CAREER EXPLORER
router.get('/careers/:clientId', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const cacheKey = `sb:careers:${clientId}`;
    const cached = await cacheGet(cacheKey);
    if (cached) {
      res.json({ ...cached, cached: true });
      return;
    }

    const { profile, journey } = await getProfileAndJourney(clientId);
    const userSkills = new Map(
      (profile?.skills || []).map((s) => [s.name.toLowerCase(), s]),
    );

    const careers = CAREER_CATALOG.map((c) => {
      const overlap = c.requiredSkills.filter((r) => userSkills.has(r.toLowerCase()));
      const missing = c.requiredSkills.filter((r) => !userSkills.has(r.toLowerCase()));
      return {
        ...c,
        overlapSkills: overlap,
        missingSkills: missing,
        isCurrentTarget:
          journey?.targetCareer?.toLowerCase() === c.title.toLowerCase() ||
          profile?.idealFuture?.targetRoles?.[0]?.toLowerCase() === c.title.toLowerCase(),
      };
    });

    const payload = { careers, targetCareer: journey?.targetCareer || '' };
    await cacheSet(cacheKey, payload, 120);
    res.json(payload);
  } catch (err) {
    console.error('GET /careers error:', err);
    res.status(500).json({ error: 'Failed to load careers.' });
  }
});

router.post('/careers/:clientId/select', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const careerId = sanitizeString(req.body?.careerId, 80);
    const selected = CAREER_CATALOG.find((c) => c.id === careerId);
    if (!selected) {
      res.status(404).json({ error: 'Career path not found.' });
      return;
    }

    const profile = await OnboardingProfile.findOne({ clientId });
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const roles = [
      selected.title,
      ...(profile.idealFuture?.targetRoles || []).filter((r) => r !== selected.title),
    ].slice(0, 3);
    profile.idealFuture = {
      ...(profile.idealFuture || {}),
      targetRoles: roles,
    };
    if (profile.startingProfile) {
      profile.startingProfile.horizonLabel = selected.title;
    }
    await profile.save();

    let journey = await CareerJourney.findOne({ clientId });
    const now = new Date();
    if (!journey) {
      journey = await CareerJourney.create(generateCareerJourney(profile.toObject()));
    } else {
      journey.targetCareer = selected.title;
      journey.trackKey = selected.trackKey;
      journey.achievements.unshift({
        id: `ach_career_${now.getTime()}`,
        date: now,
        kind: 'atlas',
        title: `Target career updated — ${selected.title}`,
        detail: 'Existing completed milestones and skills were carried forward automatically.',
      });
      await journey.save();
    }

    await cacheInvalidateClient(clientId);

    res.json({
      targetCareer: selected.title,
      profile: profile.toObject(),
      journey: journey.toObject(),
    });
  } catch (err) {
    console.error('POST /careers/select error:', err);
    res.status(500).json({ error: 'Failed to select target career.' });
  }
});

// 2. SKILL ANALYSIS
router.get('/skills/:clientId', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const cacheKey = `sb:skills:${clientId}`;
    const cached = await cacheGet(cacheKey);
    if (cached) {
      res.json({ ...cached, cached: true });
      return;
    }

    const { profile, journey } = await getProfileAndJourney(clientId);
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    const analysis = buildSkillAnalysis(profile.toObject(), journey.toObject());
    const payload = { targetCareer: journey.targetCareer, ...analysis };
    await cacheSet(cacheKey, payload, 120);
    res.json(payload);
  } catch (err) {
    console.error('GET /skills error:', err);
    res.status(500).json({ error: 'Failed to analyze skills.' });
  }
});

// 3. LEARNING EXPERIENCE
router.get('/learning/:clientId', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const { journey } = await getProfileAndJourney(clientId);
    res.json({
      modules: LEARNING_MODULES,
      completedItemIds: journey?.completedLearningItems || [],
    });
  } catch (err) {
    console.error('GET /learning error:', err);
    res.status(500).json({ error: 'Failed to load learning modules.' });
  }
});

router.post('/learning/:clientId/toggle-item', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const itemId = sanitizeString(req.body?.itemId, 80);
    if (!itemId) {
      res.status(400).json({ error: 'itemId required.' });
      return;
    }
    const { journey } = await getProfileAndJourney(clientId);
    if (!journey) {
      res.status(404).json({ error: 'Journey not found.' });
      return;
    }

    const set = new Set(journey.completedLearningItems || []);
    if (set.has(itemId)) set.delete(itemId);
    else set.add(itemId);

    journey.completedLearningItems = Array.from(set);
    await journey.save();
    res.json({ completedItemIds: journey.completedLearningItems });
  } catch (err) {
    console.error('POST /learning/toggle-item error:', err);
    res.status(500).json({ error: 'Failed to update learning progress.' });
  }
});

// 4. ASSESSMENTS
router.get('/assessments/:clientId', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const attempts = await AssessmentAttempt.find({ clientId })
      .sort({ completedAt: -1 })
      .limit(12)
      .lean();
    res.json({
      activeAssessment: ASSESSMENT_SUITE,
      attempts,
    });
  } catch (err) {
    console.error('GET /assessments error:', err);
    res.status(500).json({ error: 'Failed to load assessments.' });
  }
});

router.post('/assessments/:clientId/submit', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const graded = gradeAssessment(ASSESSMENT_SUITE, req.body?.answers || {});

    // Optional Gemini feedback enrichment on conceptual answer
    const conceptualQ = ASSESSMENT_SUITE.questions.find((q) => q.type === 'conceptual');
    const conceptualUser = req.body?.answers?.[conceptualQ?.id];
    let aiSource = 'deterministic_fallback';
    if (conceptualQ && typeof conceptualUser === 'string' && conceptualUser.trim().length > 15) {
      const aiCheck = await enrichConceptualFeedbackWithGemini(
        conceptualQ.prompt,
        conceptualUser,
        conceptualQ.sampleAnswer,
      );
      if (aiCheck && typeof aiCheck.feedback === 'string') {
        aiSource = 'gemini';
        const row = graded.results.find((r) => r.questionId === conceptualQ.id);
        if (row) {
          if (row.correct !== Boolean(aiCheck.correct)) {
            row.correct = Boolean(aiCheck.correct);
            graded.breakdownByType.conceptual.correct = row.correct ? 1 : 0;
            graded.score = graded.results.filter((r) => r.correct).length;
            graded.percent = Math.round((graded.score / graded.total) * 100);
          }
          row.feedback = aiCheck.feedback;
        }
      }
    }

    const attempt = (
      await AssessmentAttempt.create({
        clientId,
        ...graded,
        completedAt: new Date(),
      })
    ).toObject();
    await cacheInvalidateClient(clientId);
    const profileForPref = await OnboardingProfile.findOne({ clientId }).lean();
    await emitNotification({
      clientId,
      type: 'assessment_complete',
      dedupeKey: `assess_done:${attempt._id}`,
      priority: 'normal',
      title: `Assessment completed — ${graded.title} (${graded.percent}%)`,
      body: `Scored ${graded.score}/${graded.total} across multi-format reasoning items.`,
      actionLabel: 'View analytics',
      actionPath: '/analytics',
      preferences: resolvePreferences(profileForPref),
    }).catch(() => {});

    const journey = await CareerJourney.findOne({ clientId });
    if (journey) {
      journey.achievements.unshift({
        id: `ach_assess_${Date.now()}`,
        date: new Date(),
        kind: 'assessment',
        title: `Assessment completed — ${graded.title}`,
        detail: `Accurate on ${graded.score} of ${graded.total} multi-format items (${graded.percent}%).`,
      });
      journey.markModified('achievements');
      await journey.save();
    }

    res.status(201).json({ attempt, aiSource });
  } catch (err) {
    console.error('POST /assessments/submit error:', err);
    res.status(500).json({ error: 'Failed to grade assessment.' });
  }
});

// 5. JOB MATCHING
router.get('/match/:clientId/history', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const history = await JobMatchHistory.find({ clientId })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
    res.json({ history });
  } catch (err) {
    console.error('GET /match/history error:', err);
    res.status(500).json({ error: 'Failed to fetch match history.' });
  }
});

router.post('/match/:clientId/analyze', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const text = sanitizeString(req.body?.description, 8000);
    if (text.length < 30) {
      res.status(400).json({ error: 'Please paste at least a short paragraph from the job description.' });
      return;
    }

    const profile = await OnboardingProfile.findOne({ clientId }).lean();
    const report = analyzeJobDescription(
      {
        text,
        roleTitle: req.body?.roleTitle || '',
        company: req.body?.company || '',
      },
      profile?.skills || [],
    );

    const aiEnhancement = await enhanceJobMatchWithGemini(
      report.roleTitle,
      text,
      report,
    );
    if (aiEnhancement?.recommendations?.length) {
      report.recommendations = aiEnhancement.recommendations.slice(0, 3);
    }

    const saved = (
      await JobMatchHistory.create({
        clientId,
        ...report,
      })
    ).toObject();

    res.status(201).json({
      report: {
        ...saved,
        executiveNote: aiEnhancement?.executiveNote || '',
        aiSource: aiEnhancement ? 'gemini' : 'deterministic_fallback',
      },
    });
  } catch (err) {
    console.error('POST /match/analyze error:', err);
    res.status(500).json({ error: 'Failed to analyze job description.' });
  }
});

// 6. ANALYTICS
router.get('/analytics/:clientId', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const cacheKey = `sb:analytics:${clientId}`;
    const cached = await cacheGet(cacheKey);
    if (cached) {
      res.json({ ...cached, cached: true });
      return;
    }

    const { profile, journey } = await getProfileAndJourney(clientId);
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const [
      competencyProfile,
      attempts,
      projectEvaluations,
      systemDesignAttempts,
      repoAnalyses,
      vaultDocs,
    ] = await Promise.all([
      CompetencyProfile.findOne({ clientId }).lean(),
      AssessmentAttempt.find({ clientId }).sort({ completedAt: 1 }).lean(),
      ProjectEvaluation.find({ clientId }).sort({ completedAt: 1 }).lean(),
      SystemDesignAttempt.find({ clientId }).sort({ completedAt: 1 }).lean(),
      RepositoryAnalysis.find({ clientId }).sort({ analyzedAt: -1 }).lean(),
      VaultDocument.find({ clientId }).select('title collectionName chunkCount indexStatus uploadedAt').lean(),
    ]);

    const payload = buildPersonalAnalyticsPayload({
      profile: profile.toObject(),
      journey: journey.toObject(),
      competencyProfile,
      attempts,
      projectEvaluations,
      systemDesignAttempts,
      repoAnalyses,
      vaultDocs,
    });
    await cacheSet(cacheKey, payload, 60);
    res.json(payload);
  } catch (err) {
    console.error('GET /analytics error:', err);
    res.status(500).json({ error: 'Failed to load analytics.' });
  }
});

// 7. PROFILE MANAGEMENT
router.get('/profile/:clientId', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const profile = await OnboardingProfile.findOne({ clientId }).lean();
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    res.json({ profile });
  } catch (err) {
    console.error('GET /profile error:', err);
    res.status(500).json({ error: 'Failed to load profile.' });
  }
});

router.put('/profile/:clientId', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const body = req.body || {};

    const update = {
      name: sanitizeString(body.name, 80),
      email: sanitizeString(body.email, 120).toLowerCase(),
      profileType: body.profileType === 'professional' ? 'professional' : 'student',
      goal: sanitizeString(body.goal, 120),
      studentInfo: {
        degree: sanitizeString(body.studentInfo?.degree, 100),
        graduationYear: sanitizeString(body.studentInfo?.graduationYear, 12),
      },
      professionalInfo: {
        currentRole: sanitizeString(body.professionalInfo?.currentRole, 100),
        yearsExperience: sanitizeString(body.professionalInfo?.yearsExperience, 24),
      },
      idealFuture: {
        targetRoles: Array.isArray(body.idealFuture?.targetRoles)
          ? [...new Set(body.idealFuture.targetRoles.map((r) => sanitizeString(r, 60)).filter(Boolean))].slice(0, 5)
          : [],
        careerGoals: sanitizeString(body.idealFuture?.careerGoals, 800),
      },
      skills: normalizeSkills(body.skills),
      resume: {
        filename: sanitizeString(body.resume?.filename, 160),
        summary: sanitizeString(body.resume?.summary, 2000),
        updatedAt: body.resume?.filename || body.resume?.summary ? new Date() : null,
      },
      projects: Array.isArray(body.projects)
        ? body.projects
            .filter((p) => p && sanitizeString(p.title, 120))
            .slice(0, 12)
            .map((p, i) => ({
              id: sanitizeString(p.id, 60) || `prj_${Date.now()}_${i}`,
              title: sanitizeString(p.title, 120),
              description: sanitizeString(p.description, 500),
              techStack: sanitizeString(p.techStack, 180),
              url: sanitizeString(p.url, 240),
            }))
        : [],
      certifications: Array.isArray(body.certifications)
        ? body.certifications
            .filter((c) => c && sanitizeString(c.title, 140))
            .slice(0, 15)
            .map((c, i) => ({
              id: sanitizeString(c.id, 60) || `cert_${Date.now()}_${i}`,
              title: sanitizeString(c.title, 140),
              issuer: sanitizeString(c.issuer, 120),
              year: sanitizeString(c.year, 12),
              credentialUrl: sanitizeString(c.credentialUrl, 240),
            }))
        : [],
    };

    const profile = await OnboardingProfile.findOneAndUpdate(
      { clientId },
      { $set: update },
      { new: true },
    ).lean();

    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    await cacheInvalidateClient(clientId);
    res.json({ profile, persistedIn: 'mongodb' });
  } catch (err) {
    console.error('PUT /profile error:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

export default router;
