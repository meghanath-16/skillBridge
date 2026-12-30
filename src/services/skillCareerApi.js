import { getOrCreateClientId } from './onboardingApi';

async function parseJson(res, fallback) {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || fallback);
  return json;
}

export async function fetchSkillIntelligence() {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/skill-intelligence/${encodeURIComponent(clientId)}`);
  return parseJson(res, 'Could not load skill intelligence.');
}

export async function fetchCareerReadiness(targetId = '') {
  const clientId = getOrCreateClientId();
  const q = targetId ? `?targetId=${encodeURIComponent(targetId)}` : '';
  const res = await fetch(`/api/career-readiness/${encodeURIComponent(clientId)}${q}`);
  return parseJson(res, 'Could not load career readiness report.');
}

export async function toggleOfficialCertification(cert) {
  const clientId = getOrCreateClientId();
  const res = await fetch(
    `/api/career-readiness/${encodeURIComponent(clientId)}/certifications/toggle`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cert),
    },
  );
  return parseJson(res, 'Failed to update certification status.');
}
