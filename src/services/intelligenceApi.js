import { getOrCreateClientId } from './onboardingApi';

async function parseJson(res, fallback) {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || fallback);
  }
  return json;
}

export async function fetchRepoIntelligence() {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/intelligence/${encodeURIComponent(clientId)}/repositories`);
  return parseJson(res, 'Could not load repository intelligence.');
}

export async function analyzeRepository(repoFullName) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/intelligence/${encodeURIComponent(clientId)}/repositories/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ repoFullName }),
  });
  return parseJson(res, 'Failed to analyze repository.');
}

export async function saveGitHubToken(token) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/intelligence/${encodeURIComponent(clientId)}/github/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  return parseJson(res, 'Failed to save GitHub token.');
}

export async function fetchUnifiedIntegrations() {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/integrations/${encodeURIComponent(clientId)}/unified`);
  return parseJson(res, 'Could not load unified profile integrations.');
}

export async function connectPlatform(platform, payload) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/integrations/${encodeURIComponent(clientId)}/${encodeURIComponent(platform)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson(res, `Failed to connect ${platform}.`);
}

export async function disconnectPlatform(platform) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/integrations/${encodeURIComponent(clientId)}/${encodeURIComponent(platform)}`, {
    method: 'DELETE',
  });
  return parseJson(res, `Failed to disconnect ${platform}.`);
}

export async function pollBackgroundJob(jobId) {
  const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`);
  return parseJson(res, 'Could not check background job status.');
}

export async function generateRepoTest(repoFullName) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/intelligence/${encodeURIComponent(clientId)}/repositories/test/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ repoFullName }),
  });
  return parseJson(res, 'Could not generate your 10-question project test.');
}

export async function submitRepoTest({ sessionId, answers }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/intelligence/${encodeURIComponent(clientId)}/repositories/test/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, answers }),
  });
  return parseJson(res, 'Could not grade your 10-question project test.');
}
