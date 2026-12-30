import crypto from 'node:crypto';
import { Router } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { OnboardingProfile } from '../models/OnboardingProfile.js';
import { fetchGitHubEvidence } from '../services/evidenceSources.js';
import { dispatchRepoAnalysis } from '../services/analysisQueue.js';
import { syncDetectedSkillsIntoEvidence } from '../services/competencyService.js';
import {
  extractAuthUser,
  hashPassword,
  signToken,
  verifyPassword,
} from '../services/authService.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { sanitizeString } from '../validation/validateOnboarding.js';

const router = Router();
router.use(authLimiter);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ensureDb(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      error: 'MongoDB is not connected right now. Start MongoDB to use account authentication.',
      code: 'DB_UNAVAILABLE',
    });
    return false;
  }
  return true;
}

function normalizeHandles(raw = {}) {
  const cleanHandle = (v) =>
    sanitizeString(v, 160)
      .replace(/^@/, '')
      .replace(/^https?:\/\/(www\.)?(github|leetcode|hackerrank|kaggle)\.com\/(u\/|in\/)?/i, '')
      .replace(/\.git$/i, '')
      .split('/')[0]
      .trim();

  return {
    github: cleanHandle(raw.github),
    leetcode: cleanHandle(raw.leetcode),
    hackerrank: cleanHandle(raw.hackerrank),
    kaggle: cleanHandle(raw.kaggle),
    linkedin: sanitizeString(raw.linkedin, 240),
  };
}

async function applySocialHandlesToProfile({ clientId, name, email, profileType, handles }) {
  const setUpdate = {};
  if (name) setUpdate.name = name;
  if (email) setUpdate.email = email;
  if (profileType) setUpdate.profileType = profileType;
  if (handles.github) setUpdate['github.username'] = handles.github;
  if (handles.leetcode) setUpdate['leetcode.username'] = handles.leetcode;
  if (handles.linkedin) {
    setUpdate['platformConnections.linkedin.profileUrl'] = handles.linkedin;
    setUpdate['platformConnections.linkedin.status'] = 'manual';
    setUpdate['platformConnections.linkedin.lastSyncedAt'] = new Date();
  }
  if (handles.hackerrank) {
    setUpdate['platformConnections.hackerrank.username'] = handles.hackerrank;
    setUpdate['platformConnections.hackerrank.status'] = 'manual';
    setUpdate['platformConnections.hackerrank.lastSyncedAt'] = new Date();
  }
  if (handles.kaggle) {
    setUpdate['platformConnections.kaggle.username'] = handles.kaggle;
    setUpdate['platformConnections.kaggle.status'] = 'manual';
    setUpdate['platformConnections.kaggle.lastSyncedAt'] = new Date();
  }

  if (Object.keys(setUpdate).length === 0) return;
  await OnboardingProfile.findOneAndUpdate(
    { clientId },
    { $set: setUpdate, $setOnInsert: { clientId } },
    { upsert: true, setDefaultsOnInsert: true },
  );

  // Non-blocking background GitHub sync & top-repo analysis so project-level questions are ready
  if (handles.github) {
    (async () => {
      try {
        const gh = await fetchGitHubEvidence(handles.github);
        const profile = await OnboardingProfile.findOne({ clientId }).select('+github.encryptedToken');
        if (!profile) return;
        const keepToken = profile.github?.encryptedToken || '';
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
        if (gh.repositories?.[0]?.fullName) {
          await dispatchRepoAnalysis({ clientId, repoFullName: gh.repositories[0].fullName }).catch(() => {});
        }
      } catch {
        // Non-blocking: rate limits or bad handle never block signup/login
      }
    })();
  }
}

router.post('/auth/signup', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const name = sanitizeString(req.body?.name, 80);
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const profileType = req.body?.profileType === 'professional' ? 'professional' : 'student';
    const existingClientId = sanitizeString(req.body?.clientId, 120);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const exists = await User.findOne({ email: { $eq: String(email) } }).lean();
    if (exists) {
      res.status(409).json({ error: 'An account with that email already exists. Try signing in instead.' });
      return;
    }

    // Only reuse guest clientId if no existing account owns it; otherwise mint a fresh isolated ID
    let clientId = existingClientId || crypto.randomUUID();
    if (existingClientId) {
      const taken = await User.findOne({ clientId: { $eq: String(existingClientId) } }).select('_id').lean();
      if (taken) clientId = crypto.randomUUID();
    }

    const user = await User.create({
      name,
      email,
      passwordHash: hashPassword(password),
      clientId,
      profileType,
    });

    const handles = normalizeHandles(req.body?.socialHandles || {});
    await applySocialHandlesToProfile({ clientId, name, email, profileType, handles });

    const token = signToken({ userId: String(user._id), clientId: user.clientId, email: user.email });
    res.status(201).json({
      token,
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        clientId: user.clientId,
        profileType: user.profileType,
      },
      socialHandlesLinked: Object.entries(handles).filter(([, v]) => Boolean(v)).map(([k]) => k),
    });
  } catch (err) {
    if (err?.code === 11000) {
      res.status(409).json({ error: 'An account with that email already exists. Try signing in instead.' });
      return;
    }
    console.error('POST /auth/signup error:', err);
    res.status(500).json({ error: 'Failed to create account.' });
  }
});

router.post('/auth/login', async (req, res) => {
  if (!ensureDb(res)) return;
  try {
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!EMAIL_RE.test(email) || !password) {
      res.status(400).json({ error: 'Enter both your email and password.' });
      return;
    }

    const user = await User.findOne({ email: { $eq: String(email) } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Email or password did not match.' });
      return;
    }

    const handles = normalizeHandles(req.body?.socialHandles || {});
    await applySocialHandlesToProfile({
      clientId: user.clientId,
      name: user.name,
      email: user.email,
      profileType: user.profileType,
      handles,
    });

    const token = signToken({ userId: String(user._id), clientId: user.clientId, email: user.email });
    res.json({
      token,
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        clientId: user.clientId,
        profileType: user.profileType,
      },
      socialHandlesLinked: Object.entries(handles).filter(([, v]) => Boolean(v)).map(([k]) => k),
    });
  } catch (err) {
    console.error('POST /auth/login error:', err);
    res.status(500).json({ error: 'Failed to sign in.' });
  }
});

router.get('/auth/me', async (req, res) => {
  if (!ensureDb(res)) return;
  const decoded = extractAuthUser(req);
  if (!decoded || !mongoose.isValidObjectId(decoded.userId)) {
    res.status(401).json({ error: 'Not authenticated.' });
    return;
  }
  const user = await User.findOne({ _id: { $eq: String(decoded.userId) } }).select('-passwordHash').lean();
  if (!user) {
    res.status(401).json({ error: 'Session expired.' });
    return;
  }
  res.json({
    user: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      clientId: user.clientId,
      profileType: user.profileType,
    },
  });
});

export default router;
