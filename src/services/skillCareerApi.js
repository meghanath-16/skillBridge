import { apiRequest, clientApiPath } from './apiClient';

export function fetchSkillIntelligence() {
  return apiRequest(clientApiPath('skill-intelligence'), {}, 'Could not load skill intelligence.');
}

export function fetchCareerReadiness(targetId = '') {
  const q = targetId ? `?targetId=${encodeURIComponent(targetId)}` : '';
  return apiRequest(
    clientApiPath('career-readiness', q),
    {},
    'Could not load career readiness report.',
  );
}

export function toggleOfficialCertification(cert) {
  return apiRequest(
    clientApiPath('career-readiness', '/certifications/toggle'),
    { method: 'POST', body: cert },
    'Failed to update certification status.',
  );
}
