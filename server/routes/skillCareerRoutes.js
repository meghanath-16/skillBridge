import { Router } from 'express';
import { apiLimiter } from '../middleware/rateLimiters.js';
import mongoose from 'mongoose';
import { OnboardingProfile } from '../models/OnboardingProfile.js';
import { RepositoryAnalysis } from '../models/RepositoryAnalysis.js';
import { AssessmentAttempt } from '../models/AssessmentAttempt.js';
import { CompetencyProfile } from '../models/CompetencyProfile.js';
import { CareerJourney } from '../models/CareerJourney.js';
import {
  buildCareerReadinessReport,
  buildDetailedSkillIntelligence,
} from '../services/skillAndCareerIntelligence.js';
import { cacheInvalidateClient } from '../services/redisClient.js';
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

// Prompt 6 — Full 5-state Skill Intelligence & Prerequisite Graph
router.get('/skill-intelligence/:clientId', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const [profile, repos, attempts, comp, journey] = await Promise.all([
      OnboardingProfile.findOne({ clientId }).lean(),
      RepositoryAnalysis.find({ clientId }).lean(),
      AssessmentAttempt.find({ clientId }).sort({ completedAt: -1 }).limit(20).lean(),
      CompetencyProfile.findOne({ clientId }).lean(),
      CareerJourney.findOne({ clientId }).lean(),
    ]);
    if (!profile) {
      res.status(404).json({ error: 'Complete onboarding first to build skill intelligence.' });
      return;
    }

    const intelligence = buildDetailedSkillIntelligence({
      profile,
      repoAnalyses: repos,
      attempts,
      competencyProfile: comp,
      journey,
    });
    res.json({
      userName: profile.name || '',
      targetCareer: journey?.targetCareer || profile.idealFuture?.targetRoles?.[0] || '',
      ...intelligence,
    });
  } catch (err) {
    console.error('GET /skill-intelligence error:', err);
    res.status(500).json({ error: 'Failed to compile skill intelligence.' });
  }
});

// Prompt 7 — 7-Career Readiness, Prioritised Roadmap & Official Certifications
router.get('/career-readiness/:clientId', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const targetId = sanitizeString(req.query.targetId, 80);

    const [profile, repos, attempts, comp, journey] = await Promise.all([
      OnboardingProfile.findOne({ clientId }).lean(),
      RepositoryAnalysis.find({ clientId }).lean(),
      AssessmentAttempt.find({ clientId }).sort({ completedAt: -1 }).limit(20).lean(),
      CompetencyProfile.findOne({ clientId }).lean(),
      CareerJourney.findOne({ clientId }).lean(),
    ]);
    if (!profile) {
      res.status(404).json({ error: 'Complete onboarding first.' });
      return;
    }

    const intelligence = buildDetailedSkillIntelligence({
      profile,
      repoAnalyses: repos,
      attempts,
      competencyProfile: comp,
      journey,
    });
    const report = buildCareerReadinessReport({
      targetId,
      skillIntelligence: intelligence,
      profile,
    });

    res.json({ userName: profile.name || '', ...report });
  } catch (err) {
    console.error('GET /career-readiness error:', err);
    res.status(500).json({ error: 'Failed to compile career readiness report.' });
  }
});

// Toggle completed official certification cleanly in MongoDB
router.post('/career-readiness/:clientId/certifications/toggle', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const clientId = sanitizeString(req.params.clientId, 120);
    const title = sanitizeString(req.body?.title, 140);
    const issuer = sanitizeString(req.body?.provider, 120);
    const url = sanitizeString(req.body?.officialUrl, 240);
    if (!title) { res.status(400).json({ error: 'title required.' }); return; }

    const profile = await OnboardingProfile.findOne({ clientId });
    if (!profile) { res.status(404).json({ error: 'Profile not found.' }); return; }

    const exists = (profile.certifications || []).some((c) => c.title.toLowerCase() === title.toLowerCase());
    if (exists) {
      profile.certifications = profile.certifications.filter((c) => c.title.toLowerCase() !== title.toLowerCase());
    } else {
      profile.certifications.push({
        id: `cert_${Date.now()}`,
        title,
        issuer,
        year: String(new Date().getFullYear()),
        credentialUrl: url,
      });
    }
    profile.markModified('certifications');
    await profile.save();
    await cacheInvalidateClient(clientId);
    res.json({ completed: !exists, certifications: profile.certifications });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update certification progress.' });
  }
});

export default router;
