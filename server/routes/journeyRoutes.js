import { Router } from 'express';
import { apiLimiter } from '../middleware/rateLimiters.js';
import mongoose from 'mongoose';
import { OnboardingProfile } from '../models/OnboardingProfile.js';
import { CareerJourney } from '../models/CareerJourney.js';
import { RepositoryAnalysis } from '../models/RepositoryAnalysis.js';
import { AssessmentAttempt } from '../models/AssessmentAttempt.js';
import { ProjectEvaluation } from '../models/ProjectEvaluation.js';
import { SystemDesignAttempt } from '../models/SystemDesignAttempt.js';
import { CompetencyProfile } from '../models/CompetencyProfile.js';
import { VaultDocument } from '../models/VaultDocument.js';
import {
  buildClaimedVsProvenMatrix,
  getResourcesForText,
  matchRecommendedCerts,
} from '../services/learningResources.js';
import {
  bumpSkillScore,
  computeDashboardSummary,
  generateCareerJourney,
  recalculateJourneyStatuses,
  scoreLabel,
} from '../services/journeyGenerator.js';
import { sanitizeString } from '../validation/validateOnboarding.js';
import { cacheGet, cacheSet, cacheInvalidateClient } from '../services/redisClient.js';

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

// Fetch complete live dashboard payload (profile + 7-destination journey + derived summary)
router.get('/dashboard/:clientId', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const cacheKey = `sb:dashboard:${clientId}`;
    const cached = await cacheGet(cacheKey);
    if (cached) {
      res.json({ ...cached, cached: true });
      return;
    }

    const profile = await OnboardingProfile.findOne({ clientId }).lean();
    if (!profile) {
      res.status(404).json({ error: 'Onboarding profile not found.' });
      return;
    }

    let journey = await CareerJourney.findOne({ clientId }).lean();
    if (!journey) {
      const generated = generateCareerJourney(profile);
      journey = (await CareerJourney.create(generated)).toObject();
    }

    const [
      repoAnalyses,
      attempts,
      projectEvaluations,
      systemDesignAttempts,
      competencyProfile,
      vaultCount,
    ] = await Promise.all([
      RepositoryAnalysis.find({ clientId }).sort({ analyzedAt: -1 }).lean(),
      AssessmentAttempt.find({ clientId }).sort({ completedAt: -1 }).limit(25).lean(),
      ProjectEvaluation.find({ clientId }).sort({ completedAt: -1 }).limit(15).lean(),
      SystemDesignAttempt.find({ clientId }).sort({ completedAt: -1 }).limit(15).lean(),
      CompetencyProfile.findOne({ clientId }).lean(),
      VaultDocument.countDocuments({ clientId }),
    ]);

    const summary = computeDashboardSummary(profile, journey);
    const claimedVsProven = buildClaimedVsProvenMatrix({
      profile,
      repoAnalyses,
      attempts,
      projectEvaluations,
      systemDesignAttempts,
    });

    const latestDiagnosticOutcome = attempts.find((a) => a.diagnosticOutcome)?.diagnosticOutcome || null;
    const focusTopics = [
      ...(latestDiagnosticOutcome?.failedTopics || []),
      ...claimedVsProven.rows.filter((r) => r.provenState === 'failed' || r.provenState === 'partial').map((r) => r.skill),
      ...claimedVsProven.rows.filter((r) => r.provenState === 'untested').map((r) => r.skill),
      ...(profile.github?.detectedLanguages || []),
    ].filter(Boolean);

    const uniqueFocusTopics = [...new Set(focusTopics)].slice(0, 6);
    const targetRole = profile.idealFuture?.targetRoles?.[0] || profile.goal || journey.targetCareer || '';

    const completedTests = [
      ...attempts.map((a) => ({
        id: a._id,
        track: a.isBigTest ? 'big_test' : a.track,
        title: a.title,
        difficulty: a.difficulty,
        score: a.score,
        total: a.total,
        percent: a.percent,
        completedAt: a.completedAt || a.createdAt,
        passedGate: a.diagnosticOutcome ? a.diagnosticOutcome.passedGate : null,
      })),
      ...projectEvaluations.map((p) => ({
        id: p._id,
        track: 'project_eval',
        title: `${p.title} (Iter ${p.iteration})`,
        difficulty: p.difficulty,
        percent: p.overallScore,
        completedAt: p.completedAt || p.createdAt,
        passedGate: null,
      })),
      ...systemDesignAttempts.map((s) => ({
        id: s._id,
        track: 'system_design',
        title: s.title,
        difficulty: `${(s.coveredDomains || []).length}/14 domains`,
        percent: s.overallScore,
        completedAt: s.completedAt || s.createdAt,
        passedGate: null,
      })),
    ].sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));

    const githubIntelligence = {
      username: profile.github?.username || '',
      tokenConnected: Boolean(profile.github?.tokenConnected),
      lastSyncedAt: profile.github?.lastSyncedAt || null,
      detectedLanguages: profile.github?.detectedLanguages || [],
      availableReposCount: (profile.github?.repositories || []).length,
      analyzedCount: repoAnalyses.length,
      repositories: repoAnalyses.slice(0, 6).map((r) => ({
        repoFullName: r.repoFullName,
        repoName: r.repoName,
        languages: r.languages || [],
        frameworks: r.frameworks || [],
        architecturalPatterns: r.architecturalPatterns || [],
        evidenceCount: (r.skillEvidence || []).length,
        aiSummary: r.aiSummary || '',
        analyzedAt: r.analyzedAt || r.createdAt,
      })),
    };

    const payload = {
      profile,
      journey,
      summary,
      claimedVsProven,
      githubIntelligence,
      completedTests: completedTests.slice(0, 12),
      latestDiagnosticOutcome,
      certifications: {
        saved: profile.certifications || [],
        recommended: matchRecommendedCerts(uniqueFocusTopics, targetRole, profile.certifications || []),
      },
      personalizedResources: getResourcesForText(uniqueFocusTopics[0] || targetRole, uniqueFocusTopics, 6),
      focusTopics: uniqueFocusTopics,
      competencies: competencyProfile?.competencies || {},
      vaultCount,
      persistedIn: 'mongodb',
    };
    await cacheSet(cacheKey, payload, 60);
    res.json(payload);
  } catch (err) {
    console.error('GET /dashboard/:clientId error:', err);
    res.status(500).json({ error: 'Failed to load dashboard data.' });
  }
});

// Toggle a milestone completed / incomplete and recalculate destination progression
router.post('/journey/:clientId/milestones/:milestoneId/toggle', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const milestoneId = sanitizeString(req.params.milestoneId, 80);

    const profile = await OnboardingProfile.findOne({ clientId });
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    let journey = await CareerJourney.findOne({ clientId });
    if (!journey) {
      journey = await CareerJourney.create(generateCareerJourney(profile.toObject()));
    }

    let targetMilestone = null;
    let targetDest = null;
    let prevDestStatus = null;

    for (const dest of journey.destinations) {
      const found = dest.milestones.find((m) => m.id === milestoneId);
      if (found) {
        targetMilestone = found;
        targetDest = dest;
        prevDestStatus = dest.status;
        break;
      }
    }

    if (!targetMilestone || !targetDest) {
      res.status(404).json({ error: 'Milestone not found.' });
      return;
    }

    const now = new Date();
    const markingComplete = targetMilestone.status !== 'completed';
    targetMilestone.status = markingComplete ? 'completed' : 'upcoming';
    targetMilestone.completedAt = markingComplete ? now : null;

    journey.destinations = recalculateJourneyStatuses(journey.destinations.map((d) => d.toObject()));
    const updatedDest = journey.destinations.find((d) => d.id === targetDest.id);
    journey.lastUnlockedDestinationId = null;

    if (markingComplete) {
      journey.achievements.unshift({
        id: `ach_ms_${now.getTime()}`,
        date: now,
        kind: 'milestone',
        title: `Completed — ${targetMilestone.title}`,
        detail: `${targetDest.title} · ${targetMilestone.estimatedMinutes} min focused milestone.`,
      });

      if (targetMilestone.skillFocus) {
        const lower = targetMilestone.skillFocus.toLowerCase();
        const existingSkill = profile.skills.find((s) => s.name.toLowerCase() === lower);
        const scoreMap = { familiar: 1, working: 2, proficient: 3, advanced: 4 };
        const prevScore = existingSkill ? scoreMap[existingSkill.proficiency] || 1 : 0;
        const nextScore = prevScore === 0 ? 1 : bumpSkillScore(prevScore);
        const fromLabel = prevScore === 0 ? 'Unrecorded' : scoreLabel(prevScore);
        const toLabel = scoreLabel(nextScore);

        if (nextScore > prevScore) {
          if (existingSkill) {
            existingSkill.proficiency = toLabel.toLowerCase();
          } else {
            profile.skills.push({ name: targetMilestone.skillFocus, proficiency: toLabel.toLowerCase() });
          }
          await profile.save();

          journey.growthHistory.unshift({
            id: `gr_ms_${now.getTime()}`,
            date: now,
            skillName: targetMilestone.skillFocus,
            fromLevel: fromLabel,
            toLevel: toLabel,
            numericScore: nextScore,
            reason: `Completed "${targetMilestone.title}"`,
          });
        }
      }

      if (prevDestStatus !== 'completed' && updatedDest?.status === 'completed') {
        journey.lastUnlockedDestinationId = updatedDest.id;
        journey.achievements.unshift({
          id: `ach_dest_${now.getTime()}`,
          date: now,
          kind: 'destination',
          title: `Destination reached — ${updatedDest.title}`,
          detail: 'All milestones completed for this stage. Your next destination is now open.',
        });
      }
    }

    journey.markModified('destinations');
    journey.markModified('achievements');
    journey.markModified('growthHistory');
    await journey.save();

    const freshProfile = profile.toObject();
    const freshJourney = journey.toObject();
    const summary = computeDashboardSummary(freshProfile, freshJourney);
    await cacheInvalidateClient(clientId);

    res.json({
      profile: freshProfile,
      journey: freshJourney,
      summary,
      unlockedDestinationId: journey.lastUnlockedDestinationId,
      persistedIn: 'mongodb',
    });
  } catch (err) {
    console.error('POST milestone toggle error:', err);
    res.status(500).json({ error: 'Unable to update milestone.' });
  }
});

// Record an honest destination assessment calibration
router.post('/journey/:clientId/destinations/:destinationId/assess', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const destinationId = sanitizeString(req.params.destinationId, 80);
    const outcome = sanitizeString(req.body?.outcome, 40) || 'Grounded';

    const profile = await OnboardingProfile.findOne({ clientId }).lean();
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const journey = await CareerJourney.findOne({ clientId });
    if (!journey) {
      res.status(404).json({ error: 'Journey not found.' });
      return;
    }

    const dest = journey.destinations.find((d) => d.id === destinationId);
    if (!dest) {
      res.status(404).json({ error: 'Destination not found.' });
      return;
    }

    const now = new Date();
    dest.assessment.status = 'completed';
    dest.assessment.outcome = outcome;
    dest.assessment.completedAt = now;

    journey.achievements.unshift({
      id: `ach_as_${now.getTime()}`,
      date: now,
      kind: 'assessment',
      title: `Assessment recorded — ${dest.assessment.title}`,
      detail: `Self-calibration outcome: ${outcome} (${dest.title}).`,
    });

    journey.markModified('destinations');
    journey.markModified('achievements');
    await journey.save();

    const freshJourney = journey.toObject();
    const summary = computeDashboardSummary(profile, freshJourney);
    await cacheInvalidateClient(clientId);

    res.json({
      profile,
      journey: freshJourney,
      summary,
      persistedIn: 'mongodb',
    });
  } catch (err) {
    console.error('POST destination assess error:', err);
    res.status(500).json({ error: 'Unable to record assessment.' });
  }
});

// Log what the user actually learned today against their personal goal
router.post('/journey/:clientId/learned-log', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const topic = sanitizeString(req.body?.topic, 120);
    const note = sanitizeString(req.body?.note, 500);
    const goalTag = sanitizeString(req.body?.goalTag, 80);
    if (!topic) {
      res.status(400).json({ error: 'Enter the topic or skill you learned.' });
      return;
    }

    const profile = await OnboardingProfile.findOne({ clientId }).lean();
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    let journey = await CareerJourney.findOne({ clientId });
    if (!journey) {
      journey = await CareerJourney.create(generateCareerJourney(profile));
    }

    const entry = {
      id: `lrn_${Date.now()}`,
      topic,
      note,
      goalTag: goalTag || journey.targetCareer,
      date: new Date(),
    };
    journey.learnedLog = [entry, ...(journey.learnedLog || [])].slice(0, 60);
    journey.markModified('learnedLog');
    await journey.save();
    await cacheInvalidateClient(clientId);

    res.status(201).json({ entry, learnedLog: journey.learnedLog });
  } catch (err) {
    console.error('POST learned-log error:', err);
    res.status(500).json({ error: 'Unable to save learning log entry.' });
  }
});

export default router;
