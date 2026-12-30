import { getOrCreateClientId } from './onboardingApi';

async function parseJson(res, fallback) {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || fallback);
  return json;
}

export async function fetchVaultDocuments() {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/vault/${encodeURIComponent(clientId)}/documents`);
  return parseJson(res, 'Could not load Knowledge Vault documents.');
}

export async function uploadVaultFiles({ files, collectionName, subject }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/vault/${encodeURIComponent(clientId)}/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files, collectionName, subject }),
  });
  return parseJson(res, 'Failed to upload documents to Knowledge Vault.');
}

export async function reindexVaultDocument(docId, payload = {}) {
  const clientId = getOrCreateClientId();
  const res = await fetch(
    `/api/vault/${encodeURIComponent(clientId)}/documents/${encodeURIComponent(docId)}/reindex`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  return parseJson(res, 'Failed to re-index document.');
}

export async function deleteVaultDocument(docId) {
  const clientId = getOrCreateClientId();
  const res = await fetch(
    `/api/vault/${encodeURIComponent(clientId)}/documents/${encodeURIComponent(docId)}`,
    { method: 'DELETE' },
  );
  return parseJson(res, 'Failed to delete document.');
}

export async function askVaultRag({ query, documentIds = [] }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/vault/${encodeURIComponent(clientId)}/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, documentIds }),
  });
  return parseJson(res, 'Failed to query Knowledge Vault.');
}

export async function generateVaultPractice({ documentIds = [], kind = 'quiz' }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/vault/${encodeURIComponent(clientId)}/generate-practice`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ documentIds, kind }),
  });
  return parseJson(res, 'Failed to generate practice items.');
}

export async function fetchTutorSessions() {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/tutor/${encodeURIComponent(clientId)}/sessions`);
  return parseJson(res, 'Failed to load tutoring sessions.');
}

export async function sendTutorMessage({ sessionId, message, mode, depth }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/tutor/${encodeURIComponent(clientId)}/message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, message, mode, depth }),
  });
  return parseJson(res, 'Tutor request failed.');
}

export async function markTutorTopic({ sessionId, topic, bucket }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(
    `/api/tutor/${encodeURIComponent(clientId)}/sessions/${encodeURIComponent(sessionId)}/topics`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, bucket }),
    },
  );
  return parseJson(res, 'Failed to update topic tracker.');
}
