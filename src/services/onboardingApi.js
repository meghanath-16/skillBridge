import {
  apiRequest,
  getOrCreateClientId,
  readStorageJson,
  tryApiRequest,
  writeStorageJson,
} from './apiClient';

export { getOrCreateClientId };

const DRAFT_KEY = 'skillbridge_onboarding_draft_v1';
const PROFILE_KEY = 'skillbridge_completed_profile_v1';

export function loadLocalDraft() {
  return readStorageJson(DRAFT_KEY, null);
}

export function saveLocalDraft(draft) {
  writeStorageJson(DRAFT_KEY, draft);
}

export function clearLocalDraft() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(DRAFT_KEY);
}

export function saveCompletedLocalProfile(record) {
  writeStorageJson(PROFILE_KEY, record);
}

export function loadCompletedLocalProfile() {
  return readStorageJson(PROFILE_KEY, null);
}

export async function checkApiHealth() {
  const data = await tryApiRequest('/api/health');
  return data || { ok: false, mongoState: 'unreachable' };
}

export async function fetchServerDraft(clientId) {
  const json = await tryApiRequest(`/api/onboarding/draft/${encodeURIComponent(clientId)}`);
  return json?.profile ?? null;
}

export async function syncServerDraft(clientId, draft) {
  await tryApiRequest('/api/onboarding/draft', {
    method: 'PUT',
    body: { ...draft, clientId },
  });
}

export function submitOnboardingToApi(clientId, draft) {
  return apiRequest(
    '/api/onboarding',
    { method: 'POST', body: { ...draft, clientId } },
    'Could not reach the SkillBridge API server.',
  );
}

export async function fetchProfileById(id) {
  const json = await tryApiRequest(`/api/onboarding/${encodeURIComponent(id)}`);
  return json?.profile ?? null;
}
