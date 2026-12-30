import { Router } from 'express';
import { apiLimiter } from '../middleware/rateLimiters.js';
import mongoose from 'mongoose';
import { OnboardingProfile } from '../models/OnboardingProfile.js';
import {
  normalizeSkills,
  sanitizeString,
  validateCompletedOnboarding,
} from '../validation/validateOnboarding.js';
import { generateStartingProfile } from '../services/profileGenerator.js';

import { isRedisConnected, cacheInvalidateClient } from '../services/redisClient.js';
import { isGeminiConfigured } from '../services/geminiService.js';

const router = Router();
router.use(apiLimiter);

function ensureDbConnected(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      error: 'MongoDB is not connected right now. Check MONGODB_URI and ensure MongoDB is running.',
      code: 'DB_UNAVAILABLE',
    });
    return false;
  }
  return true;
}

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'skillbridge-api',
    mongoState:
      mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    redisState: isRedisConnected() ? 'connected' : 'degraded_passthrough',
    geminiConfigured: isGeminiConfigured(),
  });
});

// Load saved draft or completed profile by clientId
router.get('/onboarding/draft/:clientId', async (req, res) => {
  if (!ensureDbConnected(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    if (!clientId) {
      res.status(400).json({ error: 'clientId is required.' });
      return;
    }
    const profile = await OnboardingProfile.findOne({ clientId }).lean();
    if (!profile) {
      res.status(404).json({ error: 'No saved draft found.' });
      return;
    }
    res.json({ profile });
  } catch (err) {
    console.error('GET /onboarding/draft error:', err);
    res.status(500).json({ error: 'Failed to load onboarding draft.' });
  }
});

// Autosave draft progress across steps
router.put('/onboarding/draft', async (req, res) => {
  if (!ensureDbConnected(res)) return;
  try {
    const body = req.body ?? {};
    const clientId = sanitizeString(body.clientId, 120);
    if (!clientId) {
      res.status(400).json({ error: 'clientId is required.' });
      return;
    }

    const currentStep = Math.min(6, Math.max(1, Number(body.currentStep) || 1));
    const update = {
      clientId,
      currentStep,
      profileType: body.profileType === 'professional' ? 'professional' : 'student',
      name: sanitizeString(body.name, 80),
      email: sanitizeString(body.email, 120).toLowerCase(),
      studentInfo: {
        degree: sanitizeString(body.studentInfo?.degree, 100),
        graduationYear: sanitizeString(body.studentInfo?.graduationYear, 12),
      },
      professionalInfo: {
        currentRole: sanitizeString(body.professionalInfo?.currentRole, 100),
        yearsExperience: sanitizeString(body.professionalInfo?.yearsExperience, 24),
      },
      goal: sanitizeString(body.goal, 120),
      journeyStage: sanitizeString(body.journeyStage, 120),
      skills: normalizeSkills(body.skills),
      idealFuture: {
        targetRoles: Array.isArray(body.idealFuture?.targetRoles)
          ? [...new Set(body.idealFuture.targetRoles.map((r) => sanitizeString(r, 60)).filter(Boolean))].slice(0, 5)
          : [],
        careerGoals: sanitizeString(body.idealFuture?.careerGoals, 800),
      },
      timeAvailability: {
        mode: body.timeAvailability?.mode === 'daily' ? 'daily' : 'weekly',
        amount: Number.isFinite(Number(body.timeAvailability?.amount))
          ? Number(body.timeAvailability.amount)
          : 6,
        unit: body.timeAvailability?.mode === 'daily' ? 'minutes' : 'hours',
        rhythm: ['mornings', 'evenings', 'weekends', 'flexible'].includes(
          body.timeAvailability?.rhythm,
        )
          ? body.timeAvailability.rhythm
          : 'flexible',
      },
      learningStyle: sanitizeString(body.learningStyle, 100),
    };

    const profile = await OnboardingProfile.findOneAndUpdate(
      { clientId },
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    ).lean();

    res.json({ profile });
  } catch (err) {
    console.error('PUT /onboarding/draft error:', err);
    res.status(500).json({ error: 'Unable to save draft.' });
  }
});

// Complete onboarding, validate strictly, persist in MongoDB, and generate starting profile
router.post('/onboarding', async (req, res) => {
  if (!ensureDbConnected(res)) return;
  try {
    const { valid, errors, data } = validateCompletedOnboarding(req.body);
    if (!valid) {
      res.status(400).json({
        error: 'Please review the highlighted fields before continuing.',
        fields: errors,
      });
      return;
    }

    const startingProfile = generateStartingProfile(data);

    const profile = await OnboardingProfile.findOneAndUpdate(
      { clientId: data.clientId },
      {
        $set: {
          ...data,
          status: 'completed',
          currentStep: 6,
          startingProfile,
          completedAt: new Date(),
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    ).lean();

    await cacheInvalidateClient(data.clientId);

    res.status(201).json({
      profile,
      startingProfile,
      persistedIn: 'mongodb',
    });
  } catch (err) {
    console.error('POST /onboarding error:', err);
    res.status(500).json({ error: 'Failed to save your onboarding profile.' });
  }
});

// Fetch completed profile by Mongo _id or clientId
router.get('/onboarding/:id', async (req, res) => {
  if (!ensureDbConnected(res)) return;
  try {
    const rawId = sanitizeString(req.params.id, 120);
    const query = mongoose.isValidObjectId(rawId)
      ? { $or: [{ _id: rawId }, { clientId: rawId }] }
      : { clientId: rawId };

    const profile = await OnboardingProfile.findOne(query).lean();
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    res.json({ profile });
  } catch (err) {
    console.error('GET /onboarding/:id error:', err);
    res.status(500).json({ error: 'Unable to fetch profile.' });
  }
});

export default router;
