const CLIENT_ID_KEY = 'skillbridge_client_id_v1';
const DRAFT_KEY = 'skillbridge_onboarding_draft_v1';
const PROFILE_KEY = 'skillbridge_completed_profile_v1';

export function getOrCreateClientId() {
  if (typeof window === 'undefined') return 'server';
  let id = window.localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `sb_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export function loadLocalDraft() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLocalDraft(draft) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors.
  }
}

export function clearLocalDraft() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(DRAFT_KEY);
}

export function saveCompletedLocalProfile(record) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(record));
  } catch {
    // Ignore quota issues.
  }
}

export function loadCompletedLocalProfile() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function checkApiHealth() {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { ok: false, mongoState: 'unreachable' };
    return await res.json();
  } catch {
    return { ok: false, mongoState: 'unreachable' };
  }
}

export async function fetchServerDraft(clientId) {
  const res = await fetch(`/api/onboarding/draft/${encodeURIComponent(clientId)}`);
  if (!res.ok) return null;
  const json = await res.json();
  return json.profile ?? null;
}

export async function syncServerDraft(clientId, draft) {
  try {
    await fetch('/api/onboarding/draft', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...draft, clientId }),
    });
  } catch {
    // Silent best-effort draft sync; localStorage guarantees zero data loss.
  }
}

export async function submitOnboardingToApi(clientId, draft) {
  const res = await fetch('/api/onboarding', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...draft, clientId }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(payload.error || 'Could not reach the SkillBridge API server.');
    err.status = res.status;
    err.fields = payload.fields || {};
    err.code = payload.code || 'API_ERROR';
    throw err;
  }

  return payload;
}

export async function fetchProfileById(id) {
  const res = await fetch(`/api/onboarding/${encodeURIComponent(id)}`);
  if (!res.ok) return null;
  const json = await res.json();
  return json.profile ?? null;
}
