import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes.js';
import onboardingRoutes from './routes/onboardingRoutes.js';
import journeyRoutes from './routes/journeyRoutes.js';
import appRoutes from './routes/appRoutes.js';
import evaluationRoutes from './routes/evaluationRoutes.js';
import intelligenceRoutes from './routes/intelligenceRoutes.js';
import vaultAndTutorRoutes from './routes/vaultAndTutorRoutes.js';
import skillCareerRoutes from './routes/skillCareerRoutes.js';
import projectDesignRoutes from './routes/projectDesignRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { enforceClientIsolation } from './services/authService.js';
import { apiGateLimiter, rootLimiter } from './middleware/rateLimiters.js';
import { initRedis } from './services/redisClient.js';
import { initBullMqIfRedisReady } from './services/analysisQueue.js';

const PORT = Number(process.env.PORT) || 5000;
const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/skillbridge';
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true,
  }),
);
app.use(express.json({ limit: '5mb' }));
app.get('/', rootLimiter, (_req, res) => {
  res.json({
    ok: true,
    service: 'skillbridge-api',
    health: '/api/health',
    mongoState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.use('/api', apiGateLimiter, enforceClientIsolation);

app.use('/api', authRoutes);
app.use('/api', onboardingRoutes);
app.use('/api', journeyRoutes);
app.use('/api', appRoutes);
app.use('/api', evaluationRoutes);
app.use('/api', intelligenceRoutes);
app.use('/api', vaultAndTutorRoutes);
app.use('/api', skillCareerRoutes);
app.use('/api', projectDesignRoutes);
app.use('/api', notificationRoutes);

app.use((err, _req, res, _next) => {
  console.error('Unhandled API error:', err);
  res.status(500).json({ error: 'Unexpected server error.' });
});

async function start() {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(
      `Connected to MongoDB (${mongoose.connection.host || 'cluster'} / db: ${mongoose.connection.name || 'skillbridge'})`,
    );
  } catch (err) {
    console.warn(
      `Warning: MongoDB connection failed (${err.message}). API will respond 503 on database routes until MongoDB is reachable.`,
    );
  }

  await initRedis();
  initBullMqIfRedisReady();

  const server = app.listen(PORT, () => {
    console.log(`SkillBridge API listening on http://localhost:${PORT}`);
  });
  server.on('error', (err) => {
    if (err?.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Stop the existing server or change PORT in server/.env.`);
    } else {
      console.error('Server failed to start:', err.message);
    }
    process.exit(1);
  });
}

start();
