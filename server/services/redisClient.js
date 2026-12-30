import Redis from 'ioredis';

const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
let client = null;
let connected = false;

export async function initRedis() {
  try {
    client = new Redis(REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      retryStrategy: () => null, // Fail fast locally rather than spamming logs when Redis is absent
    });
    client.on('ready', () => {
      connected = true;
    });
    client.on('end', () => {
      connected = false;
    });
    client.on('error', () => {
      connected = false;
    });
    await client.connect();
    connected = true;
    let hostLabel = 'redis';
    try { hostLabel = new URL(REDIS_URL).host; } catch { /* ignore */ }
    console.log(`Connected to Redis (${hostLabel})`);
  } catch (err) {
    connected = false;
    console.warn(`Warning: Redis not reachable (${err.message}). Caching and queue will operate in degraded pass-through mode.`);
  }
}

export function isRedisConnected() {
  return Boolean(client && connected && client.status === 'ready');
}

export async function cacheGet(key) {
  if (!isRedisConnected()) return null;
  try {
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key, value, ttlSeconds = 120) {
  if (!isRedisConnected()) return;
  try {
    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch {
    // Non-fatal cache write failure
  }
}

export async function cacheInvalidateClient(clientId) {
  if (!isRedisConnected() || !clientId) return;
  try {
    const keys = [
      `sb:analytics:${clientId}`,
      `sb:skills:${clientId}`,
      `sb:careers:${clientId}`,
      `sb:dashboard:${clientId}`,
    ];
    await client.del(...keys);
  } catch {
    // Non-fatal cache invalidation failure
  }
}

// Lightweight background job tracking backed by Redis (with in-memory fallback map when Redis is offline)
const memoryJobs = new Map();

export async function recordBackgroundJob(jobId, data) {
  const payload = { ...data, updatedAt: new Date().toISOString() };
  if (isRedisConnected()) {
    try {
      await client.set(`sb:job:${jobId}`, JSON.stringify(payload), 'EX', 600);
      await client.lpush('sb:queue:history', jobId);
      await client.ltrim('sb:queue:history', 0, 49);
      return payload;
    } catch {
      // Fallback below
    }
  }
  memoryJobs.set(jobId, payload);
  return payload;
}

export async function getBackgroundJob(jobId) {
  if (isRedisConnected()) {
    try {
      const raw = await client.get(`sb:job:${jobId}`);
      if (raw) return JSON.parse(raw);
    } catch {
      // Fallback below
    }
  }
  return memoryJobs.get(jobId) || null;
}
