import { apiRequest, clientApiPath } from './apiClient';

export function fetchRepoIntelligence() {
  return apiRequest(
    clientApiPath('intelligence', '/repositories'),
    {},
    'Could not load repository intelligence.',
  );
}

export function analyzeRepository(repoFullName) {
  return apiRequest(
    clientApiPath('intelligence', '/repositories/analyze'),
    { method: 'POST', body: { repoFullName } },
    'Failed to analyze repository.',
  );
}

export function saveGitHubToken(token) {
  return apiRequest(
    clientApiPath('intelligence', '/github/token'),
    { method: 'POST', body: { token } },
    'Failed to save GitHub token.',
  );
}

export function fetchUnifiedIntegrations() {
  return apiRequest(
    clientApiPath('integrations', '/unified'),
    {},
    'Could not load unified profile integrations.',
  );
}

export function connectPlatform(platform, payload) {
  return apiRequest(
    clientApiPath('integrations', `/${encodeURIComponent(platform)}`),
    { method: 'POST', body: payload },
    `Failed to connect ${platform}.`,
  );
}

export function disconnectPlatform(platform) {
  return apiRequest(
    clientApiPath('integrations', `/${encodeURIComponent(platform)}`),
    { method: 'DELETE' },
    `Failed to disconnect ${platform}.`,
  );
}

export function pollBackgroundJob(jobId) {
  return apiRequest(`/api/jobs/${encodeURIComponent(jobId)}`, {}, 'Could not check background job status.');
}

export function generateRepoTest(repoFullName) {
  return apiRequest(
    clientApiPath('intelligence', '/repositories/test/generate'),
    { method: 'POST', body: { repoFullName } },
    'Could not generate your 10-question project test.',
  );
}

export function submitRepoTest({ sessionId, answers }) {
  return apiRequest(
    clientApiPath('intelligence', '/repositories/test/submit'),
    { method: 'POST', body: { sessionId, answers } },
    'Could not grade your 10-question project test.',
  );
}
