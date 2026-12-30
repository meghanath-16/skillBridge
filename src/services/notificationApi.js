import { getOrCreateClientId } from './onboardingApi';

async function parseJson(res, fallback) {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.error || fallback);
    err.status = res.status;
    throw err;
  }
  return json;
}

export async function fetchNotifications() {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/notifications/${encodeURIComponent(clientId)}`);
  return parseJson(res, 'Could not load notifications.');
}

export async function markNotificationRead(id) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/notifications/${encodeURIComponent(clientId)}/${encodeURIComponent(id)}/read`, {
    method: 'POST',
  });
  return parseJson(res, 'Failed to mark notification read.');
}

export async function markAllNotificationsRead() {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/notifications/${encodeURIComponent(clientId)}/read-all`, {
    method: 'POST',
  });
  return parseJson(res, 'Failed to mark notifications read.');
}

export async function dismissNotification(id) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/notifications/${encodeURIComponent(clientId)}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return parseJson(res, 'Failed to dismiss notification.');
}

export async function saveNotificationPreferences({ preferences, learningGoal }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/notifications/${encodeURIComponent(clientId)}/preferences`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preferences, learningGoal }),
  });
  return parseJson(res, 'Failed to save preferences.');
}
