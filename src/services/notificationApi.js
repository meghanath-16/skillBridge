import { apiRequest, clientApiPath } from './apiClient';

export function fetchNotifications() {
  return apiRequest(clientApiPath('notifications'), {}, 'Could not load notifications.');
}

export function markNotificationRead(id) {
  return apiRequest(
    clientApiPath('notifications', `/${encodeURIComponent(id)}/read`),
    { method: 'POST' },
    'Failed to mark notification read.',
  );
}

export function markAllNotificationsRead() {
  return apiRequest(
    clientApiPath('notifications', '/read-all'),
    { method: 'POST' },
    'Failed to mark notifications read.',
  );
}

export function dismissNotification(id) {
  return apiRequest(
    clientApiPath('notifications', `/${encodeURIComponent(id)}`),
    { method: 'DELETE' },
    'Failed to dismiss notification.',
  );
}

export function saveNotificationPreferences({ preferences, learningGoal }) {
  return apiRequest(
    clientApiPath('notifications', '/preferences'),
    { method: 'PUT', body: { preferences, learningGoal } },
    'Failed to save preferences.',
  );
}
