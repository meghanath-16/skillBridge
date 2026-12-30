import { Router } from 'express';
import { apiLimiter } from '../middleware/rateLimiters.js';
import mongoose from 'mongoose';
import { OnboardingProfile } from '../models/OnboardingProfile.js';
import { CareerJourney } from '../models/CareerJourney.js';
import { CompetencyProfile } from '../models/CompetencyProfile.js';
import { AssessmentAttempt } from '../models/AssessmentAttempt.js';
import { ProjectEvaluation } from '../models/ProjectEvaluation.js';
import { SystemDesignAttempt } from '../models/SystemDesignAttempt.js';
import { RepositoryAnalysis } from '../models/RepositoryAnalysis.js';
import { VaultDocument } from '../models/VaultDocument.js';
import { Notification } from '../models/Notification.js';
import { buildPersonalAnalyticsPayload } from '../services/analyticsEngine.js';
import {
  DEFAULT_LEARNING_GOAL,
  generateConsistentLearningNotifications,
  resolvePreferences,
} from '../services/notificationService.js';
import { cacheInvalidateClient, isRedisConnected } from '../services/redisClient.js';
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

router.get('/notifications/:clientId', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const profile = await OnboardingProfile.findOne({ clientId }).lean();
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const [
      journey,
      competencyProfile,
      attempts,
      projectEvaluations,
      systemDesignAttempts,
      repoAnalyses,
      vaultDocs,
    ] = await Promise.all([
      CareerJourney.findOne({ clientId }).lean(),
      CompetencyProfile.findOne({ clientId }).lean(),
      AssessmentAttempt.find({ clientId }).sort({ completedAt: -1 }).limit(30).lean(),
      ProjectEvaluation.find({ clientId }).sort({ completedAt: -1 }).limit(20).lean(),
      SystemDesignAttempt.find({ clientId }).sort({ completedAt: -1 }).limit(20).lean(),
      RepositoryAnalysis.find({ clientId }).sort({ analyzedAt: -1 }).limit(20).lean(),
      VaultDocument.find({ clientId }).select('title collectionName chunkCount indexStatus uploadedAt').lean(),
    ]);

    const analytics = buildPersonalAnalyticsPayload({
      profile,
      journey,
      competencyProfile,
      attempts,
      projectEvaluations,
      systemDesignAttempts,
      repoAnalyses,
      vaultDocs,
    });

    await generateConsistentLearningNotifications({
      clientId,
      profile,
      analytics,
      consistency: analytics.consistency,
    });

    const notifications = await Notification.find({ clientId, dismissed: false })
      .sort({ createdAt: -1 })
      .limit(25)
      .lean();

    const unreadCount = notifications.filter((n) => !n.read).length;

    res.json({
      notifications,
      unreadCount,
      consistency: analytics.consistency,
      preferences: resolvePreferences(profile),
      learningGoal: {
        weeklySessionsTarget: profile.learningGoal?.weeklySessionsTarget || DEFAULT_LEARNING_GOAL.weeklySessionsTarget,
        dailyMinutesTarget: profile.learningGoal?.dailyMinutesTarget || DEFAULT_LEARNING_GOAL.dailyMinutesTarget,
      },
      redisLive: isRedisConnected(),
    });
  } catch (err) {
    console.error('GET /notifications error:', err);
    res.status(500).json({ error: 'Failed to load notifications.' });
  }
});

router.post('/notifications/:clientId/:id/read', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const id = sanitizeString(req.params.id, 64);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid notification ID.' });
      return;
    }
    const updated = await Notification.findOneAndUpdate(
      { _id: id, clientId },
      { $set: { read: true } },
      { new: true },
    ).lean();
    if (!updated) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    res.json({ notification: updated });
  } catch (err) {
    console.error('POST /notifications/read error:', err);
    res.status(500).json({ error: 'Failed to update notification.' });
  }
});

router.post('/notifications/:clientId/read-all', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    await Notification.updateMany({ clientId, read: false, dismissed: false }, { $set: { read: true } });
    res.json({ ok: true });
  } catch (err) {
    console.error('POST /notifications/read-all error:', err);
    res.status(500).json({ error: 'Failed to mark notifications read.' });
  }
});

router.delete('/notifications/:clientId/:id', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const id = sanitizeString(req.params.id, 64);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid notification ID.' });
      return;
    }
    const updated = await Notification.findOneAndUpdate(
      { _id: id, clientId },
      { $set: { dismissed: true, read: true } },
      { new: true },
    ).lean();
    if (!updated) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('DELETE /notifications error:', err);
    res.status(500).json({ error: 'Failed to dismiss notification.' });
  }
});

router.put('/notifications/:clientId/preferences', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const body = req.body || {};
    const prefs = body.preferences || {};
    const goal = body.learningGoal || {};

    const clampedMax = Math.max(1, Math.min(10, Number(prefs.maxPerDay) || 4));
    const clampedWeekly = Math.max(1, Math.min(14, Number(goal.weeklySessionsTarget) || 4));
    const clampedDailyMin = Math.max(10, Math.min(240, Number(goal.dailyMinutesTarget) || 35));

    const update = {
      notificationPreferences: {
        dailyRecommendations: prefs.dailyRecommendations !== false,
        assessmentReminders: prefs.assessmentReminders !== false,
        revisionReminders: prefs.revisionReminders !== false,
        repoEvidenceAlerts: prefs.repoEvidenceAlerts !== false,
        completionAlerts: prefs.completionAlerts !== false,
        weeklySummaries: prefs.weeklySummaries !== false,
        maxPerDay: clampedMax,
      },
      learningGoal: {
        weeklySessionsTarget: clampedWeekly,
        dailyMinutesTarget: clampedDailyMin,
      },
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
    res.json({
      preferences: update.notificationPreferences,
      learningGoal: update.learningGoal,
    });
  } catch (err) {
    console.error('PUT /notifications/preferences error:', err);
    res.status(500).json({ error: 'Failed to save notification preferences.' });
  }
});

export default router;
