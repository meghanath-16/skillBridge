export const CLIENT_ID_KEY = 'skillbridge_client_id_v1';
export const TOKEN_KEY = 'skillbridge_auth_token_v1';

export function readStorageJson(key, fallback = null) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorageJson(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors.
  }
}

export function getAuthToken() {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(TOKEN_KEY) || '';
}

export function getOrCreateClientId() {
  if (typeof window === 'undefined') return 'server';
  let id = window.localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      id = crypto.randomUUID();
    } else if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      id = `sb_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
    } else {
      id = `sb_${Date.now()}`;
    }
    window.localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export function clientApiPath(resource, suffix = '', explicitClientId = '') {
  const clientId = explicitClientId || getOrCreateClientId();
  return `/api/${resource}/${encodeURIComponent(clientId)}${suffix}`;
}

function buildFetchOptions({ method = 'GET', body, headers = {}, withAuth = false } = {}) {
  const nextHeaders = { ...headers };
  if (body !== undefined && !nextHeaders['Content-Type']) {
    nextHeaders['Content-Type'] = 'application/json';
  }
  if (withAuth) {
    const token = getAuthToken();
    if (token && !nextHeaders.Authorization) {
      nextHeaders.Authorization = `Bearer ${token}`;
    }
  }
  const init = { method };
  if (Object.keys(nextHeaders).length > 0) init.headers = nextHeaders;
  if (body !== undefined) init.body = JSON.stringify(body);
  return init;
}

export async function apiRequest(path, options = {}, fallbackMessage = 'Request failed.') {
  const res = await fetch(path, buildFetchOptions(options));
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.error || fallbackMessage);
    err.status = res.status;
    err.code = json.code || 'API_ERROR';
    err.fields = json.fields || {};
    throw err;
  }
  return json;
}

export async function tryApiRequest(path, options = {}) {
  try {
    const res = await fetch(path, buildFetchOptions(options));
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
