import { apiRequest, clientApiPath } from './apiClient';

export function fetchEvaluationOverview() {
  return apiRequest(
    clientApiPath('evaluation', '/overview'),
    {},
    'Could not load evaluation overview. Ensure the SkillBridge server is running.',
  );
}

export function connectGitHubSource(username) {
  return apiRequest(
    clientApiPath('evaluation', '/sources/github'),
    { method: 'POST', body: { username } },
    'Failed to sync GitHub repositories.',
  );
}

export function connectLeetCodeSource(username) {
  return apiRequest(
    clientApiPath('evaluation', '/sources/leetcode'),
    { method: 'POST', body: { username } },
    'Failed to sync LeetCode profile.',
  );
}

export function uploadLearningMaterial({ title, filename, content }) {
  return apiRequest(
    clientApiPath('evaluation', '/sources/materials'),
    { method: 'POST', body: { title, filename, content } },
    'Failed to save learning material.',
  );
}

export function deleteLearningMaterial(materialId) {
  return apiRequest(
    clientApiPath('evaluation', `/sources/materials/${encodeURIComponent(materialId)}`),
    { method: 'DELETE' },
    'Failed to remove learning material.',
  );
}

export function generateEvaluationSession({ track, difficultyOverride }) {
  return apiRequest(
    clientApiPath('evaluation', '/generate'),
    { method: 'POST', body: { track, difficultyOverride } },
    'Failed to generate evaluation session.',
  );
}

export function generateBigMasteryTest({ topics, difficultyOverride } = {}) {
  return apiRequest(
    clientApiPath('evaluation', '/generate-big-test'),
    { method: 'POST', body: { topics, difficultyOverride } },
    'Failed to generate Big Mastery Test.',
  );
}

export function runSandboxTests({ sessionId, code }) {
  return apiRequest(
    clientApiPath('evaluation', '/run-tests'),
    { method: 'POST', body: { sessionId, code } },
    'Failed to execute tests in sandbox.',
  );
}

export function submitEvaluationSession({ sessionId, answers, code }) {
  return apiRequest(
    clientApiPath('evaluation', '/submit'),
    { method: 'POST', body: { sessionId, answers, code } },
    'Failed to submit evaluation.',
  );
}
