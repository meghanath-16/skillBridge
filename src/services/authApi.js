import { getOrCreateClientId } from './onboardingApi';

const TOKEN_KEY = 'skillbridge_auth_token_v1';
const USER_KEY = 'skillbridge_auth_user_v1';
const CLIENT_ID_KEY = 'skillbridge_client_id_v1';
const USER_SCOPED_KEYS = [
  'skillbridge_onboarding_draft_v1',
  'skillbridge_completed_profile_v1',
  'skillbridge_journey_v1',
  'skillbridge_learning_items_v1',
  'skillbridge_assessment_attempts_v1',
  'skillbridge_job_matches_v1',
];

function clearUserScopedCaches() {
  if (typeof window === 'undefined') return;
  for (const key of USER_SCOPED_KEYS) {
    window.localStorage.removeItem(key);
  }
}

export function getAuthToken() {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(TOKEN_KEY) || '';
}

export function getStoredAuthUser() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.localStorage.removeItem(CLIENT_ID_KEY);
  clearUserScopedCaches();
}

function saveSession(token, user) {
  if (typeof window === 'undefined') return;
  const prevClientId = window.localStorage.getItem(CLIENT_ID_KEY);
  if (user?.clientId && prevClientId && prevClientId !== user.clientId) {
    clearUserScopedCaches();
  }
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  if (user?.clientId) {
    window.localStorage.setItem(CLIENT_ID_KEY, user.clientId);
  }
}

export async function signupAccount({ name, email, password, profileType, socialHandles }) {
  const clientId = getOrCreateClientId();
  const payload = {
    name: String(name || '').trim(),
    email: String(email || '').trim().toLowerCase(),
    password: String(password || ''),
    profileType,
    clientId,
  };
  if (socialHandles) payload.socialHandles = socialHandles;

  const res = await fetch('/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || 'Could not create account.');
  saveSession(json.token, json.user);
  return json.user;
}

export async function loginAccount({ email, password, socialHandles }) {
  const payload = {
    email: String(email || '').trim().toLowerCase(),
    password: String(password || ''),
  };
  if (socialHandles) payload.socialHandles = socialHandles;

  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || 'Could not sign in.');
  saveSession(json.token, json.user);
  return json.user;
}

export async function fetchCurrentUser() {
  const token = getAuthToken();
  if (!token) return null;
  try {
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      clearAuthSession();
      return null;
    }
    const json = await res.json();
    if (json.user) window.localStorage.setItem(USER_KEY, JSON.stringify(json.user));
    return json.user || null;
  } catch {
    return getStoredAuthUser();
  }
}
