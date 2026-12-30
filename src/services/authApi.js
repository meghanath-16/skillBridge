import {
  CLIENT_ID_KEY,
  TOKEN_KEY,
  apiRequest,
  getAuthToken,
  getOrCreateClientId,
  readStorageJson,
  writeStorageJson,
} from './apiClient';

export { getAuthToken };

const USER_KEY = 'skillbridge_auth_user_v1';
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

export function getStoredAuthUser() {
  return readStorageJson(USER_KEY, null);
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
  writeStorageJson(USER_KEY, user);
  if (user?.clientId) {
    window.localStorage.setItem(CLIENT_ID_KEY, user.clientId);
  }
}

export async function signupAccount({ name, email, password, profileType, socialHandles }) {
  const payload = {
    name: String(name || '').trim(),
    email: String(email || '').trim().toLowerCase(),
    password: String(password || ''),
    profileType,
    clientId: getOrCreateClientId(),
  };
  if (socialHandles) payload.socialHandles = socialHandles;

  const json = await apiRequest(
    '/api/auth/signup',
    { method: 'POST', body: payload },
    'Could not create account.',
  );
  saveSession(json.token, json.user);
  return json.user;
}

export async function loginAccount({ email, password, socialHandles }) {
  const payload = {
    email: String(email || '').trim().toLowerCase(),
    password: String(password || ''),
  };
  if (socialHandles) payload.socialHandles = socialHandles;

  const json = await apiRequest(
    '/api/auth/login',
    { method: 'POST', body: payload },
    'Could not sign in.',
  );
  saveSession(json.token, json.user);
  return json.user;
}

export async function fetchCurrentUser() {
  const token = getAuthToken();
  if (!token) return null;
  try {
    const json = await apiRequest('/api/auth/me', { withAuth: true }, 'Session expired.');
    if (json.user) writeStorageJson(USER_KEY, json.user);
    return json.user || null;
  } catch (err) {
    if (err.status) {
      clearAuthSession();
      return null;
    }
    return getStoredAuthUser();
  }
}
