import crypto from 'node:crypto';
import { Queue, Worker } from 'bullmq';
import { isRedisConnected, recordBackgroundJob } from './redisClient.js';
import { RepositoryAnalysis } from '../models/RepositoryAnalysis.js';
import { OnboardingProfile } from '../models/OnboardingProfile.js';
import { runDeepRepositoryAnalysis } from './githubIntelligence.js';
import { syncDetectedSkillsIntoEvidence } from './competencyService.js';
import { cacheInvalidateClient } from './redisClient.js';
import { emitNotification, resolvePreferences } from './notificationService.js';

let repoQueue = null;
let repoWorker = null;

async function processRepoAnalysisJob({ jobId, clientId, repoFullName }) {
  await recordBackgroundJob(jobId, {
    status: 'processing',
    type: 'github_repo_analysis',
    repoFullName,
    clientId,
  });

  const profile = await OnboardingProfile.findOne({ clientId }).select('+github.encryptedToken');
  const prev = await RepositoryAnalysis.findOne({ clientId, repoFullName }).lean();

  let result;
  try {
    result = await runDeepRepositoryAnalysis({
      repoFullName,
      encryptedToken: profile?.github?.encryptedToken || '',
      previousAnalysis: prev,
    });
  } catch (err) {
    await recordBackgroundJob(jobId, {
      status: 'failed',
      type: 'github_repo_analysis',
      repoFullName,
      clientId,
      error: err.message || 'Repository analysis failed.',
    });
    throw err;
  }

  const saved = (
    await RepositoryAnalysis.findOneAndUpdate(
      { clientId, repoFullName },
      { $set: { ...result, clientId } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    ).lean()
  );

  if (profile) {
    const skillsToSync = [
      ...result.frameworks,
      ...result.skillEvidence.map((s) => s.skill),
    ];
    syncDetectedSkillsIntoEvidence(profile, skillsToSync, `Repo: ${repoFullName}`);
    profile.markModified('evidenceSkills');
    await profile.save();
  }

  await cacheInvalidateClient(clientId);

  const completed = {
    status: 'completed',
    type: 'github_repo_analysis',
    repoFullName,
    aiSource: result.aiSource,
    incrementalStats: result.incrementalStats,
    analysis: saved,
  };
  await recordBackgroundJob(jobId, completed);

  const prefs = resolvePreferences(profile);
  const newEvidenceCount = (result.skillEvidence || []).length;
  await emitNotification({
    clientId,
    type: 'analysis_complete',
    dedupeKey: `repo_done:${jobId}`,
    priority: 'normal',
    title: `Repository analysis ready — ${result.repoName || repoFullName}`,
    body: `Analyzed ${result.incrementalStats?.analyzedFiles || 0} file(s), skipped ${result.incrementalStats?.skippedUnchangedFiles || 0} unchanged.`,
    actionLabel: 'Inspect evidence',
    actionPath: '/profile',
    preferences: prefs,
  }).catch(() => {});

  if (newEvidenceCount > 0) {
    const sample = result.skillEvidence.slice(0, 3).map((s) => s.skill).join(', ');
    await emitNotification({
      clientId,
      type: 'repo_evidence',
      dedupeKey: `repo_ev:${repoFullName}:${newEvidenceCount}`,
      priority: 'normal',
      title: `${newEvidenceCount} skill evidence item${newEvidenceCount === 1 ? '' : 's'} detected`,
      body: `Found in ${repoFullName}: ${sample}. Verify understanding with Repo Coach or an evaluation.`,
      actionLabel: 'Open skills',
      actionPath: '/skills',
      preferences: prefs,
    }).catch(() => {});
  }

  return completed;
}

export function initBullMqIfRedisReady() {
  if (!isRedisConnected() || repoQueue) return false;
  try {
    const connection = { url: process.env.REDIS_URL || 'redis://127.0.0.1:6379' };
    repoQueue = new Queue('skillbridge-repo-intelligence', { connection });
    repoWorker = new Worker(
      'skillbridge-repo-intelligence',
      async (job) => processRepoAnalysisJob(job.data),
      { connection, concurrency: 2 },
    );
    repoWorker.on('error', () => {
      // Suppress transient disconnect spam
    });
    repoQueue.on('error', () => {
      // Suppress transient disconnect spam
    });
    console.log('BullMQ repo intelligence worker initialized.');
    return true;
  } catch (err) {
    console.warn('BullMQ skipped:', err.message);
    return false;
  }
}

/**
 * Enqueue via BullMQ when Redis is live, or execute cleanly inline otherwise.
 */
export async function dispatchRepoAnalysis({ clientId, repoFullName }) {
  const jobId = `repo_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;

  if (isRedisConnected() && repoQueue) {
    await recordBackgroundJob(jobId, {
      status: 'queued',
      type: 'github_repo_analysis',
      repoFullName,
      clientId,
    });
    await repoQueue.add('analyze', { jobId, clientId, repoFullName }, { jobId });
    return { jobId, mode: 'bullmq_queued', status: 'queued' };
  }

  const completed = await processRepoAnalysisJob({ jobId, clientId, repoFullName });
  return { jobId, mode: 'inline', ...completed };
}
