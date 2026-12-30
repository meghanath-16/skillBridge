import { getOrCreateClientId } from './onboardingApi';

async function parseResponse(res, fallbackMessage) {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.error || fallbackMessage);
    err.status = res.status;
    err.code = json.code || 'API_ERROR';
    throw err;
  }
  return json;
}

export async function fetchEvaluationOverview() {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/evaluation/${encodeURIComponent(clientId)}/overview`);
  return parseResponse(res, 'Could not load evaluation overview. Ensure the SkillBridge server is running.');
}

export async function connectGitHubSource(username) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/evaluation/${encodeURIComponent(clientId)}/sources/github`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username }),
  });
  return parseResponse(res, 'Failed to sync GitHub repositories.');
}

export async function connectLeetCodeSource(username) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/evaluation/${encodeURIComponent(clientId)}/sources/leetcode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username }),
  });
  return parseResponse(res, 'Failed to sync LeetCode profile.');
}

export async function uploadLearningMaterial({ title, filename, content }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/evaluation/${encodeURIComponent(clientId)}/sources/materials`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, filename, content }),
  });
  return parseResponse(res, 'Failed to save learning material.');
}

export async function deleteLearningMaterial(materialId) {
  const clientId = getOrCreateClientId();
  const res = await fetch(
    `/api/evaluation/${encodeURIComponent(clientId)}/sources/materials/${encodeURIComponent(materialId)}`,
    { method: 'DELETE' },
  );
  return parseResponse(res, 'Failed to remove learning material.');
}

export async function generateEvaluationSession({ track, difficultyOverride }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/evaluation/${encodeURIComponent(clientId)}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ track, difficultyOverride }),
  });
  return parseResponse(res, 'Failed to generate evaluation session.');
}

export async function generateBigMasteryTest({ topics, difficultyOverride } = {}) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/evaluation/${encodeURIComponent(clientId)}/generate-big-test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topics, difficultyOverride }),
  });
  return parseResponse(res, 'Failed to generate Big Mastery Test.');
}

export async function runSandboxTests({ sessionId, code }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/evaluation/${encodeURIComponent(clientId)}/run-tests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, code }),
  });
  return parseResponse(res, 'Failed to execute tests in sandbox.');
}

export async function submitEvaluationSession({ sessionId, answers, code }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/evaluation/${encodeURIComponent(clientId)}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, answers, code }),
  });
  return parseResponse(res, 'Failed to submit evaluation.');
}
