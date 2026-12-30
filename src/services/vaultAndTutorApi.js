import { apiRequest, clientApiPath } from './apiClient';

export function fetchVaultDocuments() {
  return apiRequest(
    clientApiPath('vault', '/documents'),
    {},
    'Could not load Knowledge Vault documents.',
  );
}

export function uploadVaultFiles({ files, collectionName, subject }) {
  return apiRequest(
    clientApiPath('vault', '/documents'),
    { method: 'POST', body: { files, collectionName, subject } },
    'Failed to upload documents to Knowledge Vault.',
  );
}

export function reindexVaultDocument(docId, payload = {}) {
  return apiRequest(
    clientApiPath('vault', `/documents/${encodeURIComponent(docId)}/reindex`),
    { method: 'PUT', body: payload },
    'Failed to re-index document.',
  );
}

export function deleteVaultDocument(docId) {
  return apiRequest(
    clientApiPath('vault', `/documents/${encodeURIComponent(docId)}`),
    { method: 'DELETE' },
    'Failed to delete document.',
  );
}

export function askVaultRag({ query, documentIds = [] }) {
  return apiRequest(
    clientApiPath('vault', '/ask'),
    { method: 'POST', body: { query, documentIds } },
    'Failed to query Knowledge Vault.',
  );
}

export function generateVaultPractice({ documentIds = [], kind = 'quiz' }) {
  return apiRequest(
    clientApiPath('vault', '/generate-practice'),
    { method: 'POST', body: { documentIds, kind } },
    'Failed to generate practice items.',
  );
}

export function fetchTutorSessions() {
  return apiRequest(
    clientApiPath('tutor', '/sessions'),
    {},
    'Failed to load tutoring sessions.',
  );
}

export function sendTutorMessage({ sessionId, message, mode, depth }) {
  return apiRequest(
    clientApiPath('tutor', '/message'),
    { method: 'POST', body: { sessionId, message, mode, depth } },
    'Tutor request failed.',
  );
}

export function markTutorTopic({ sessionId, topic, bucket }) {
  return apiRequest(
    clientApiPath('tutor', `/sessions/${encodeURIComponent(sessionId)}/topics`),
    { method: 'POST', body: { topic, bucket } },
    'Failed to update topic tracker.',
  );
}
