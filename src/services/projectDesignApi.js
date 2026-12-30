import { getOrCreateClientId } from './onboardingApi';

async function parseJson(res, fallback) {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || fallback);
  return json;
}

export async function fetchProjectsEval() {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/projects-eval/${encodeURIComponent(clientId)}`);
  return parseJson(res, 'Could not load project evaluation tasks.');
}

export async function runProjectTests({ taskId, code }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/projects-eval/${encodeURIComponent(clientId)}/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ taskId, code }),
  });
  return parseJson(res, 'Failed to run isolated project tests.');
}

export async function submitProjectEvaluation({ taskId, code, explanation }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/projects-eval/${encodeURIComponent(clientId)}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ taskId, code, explanation }),
  });
  return parseJson(res, 'Failed to evaluate project submission.');
}

export async function fetchSystemDesignData() {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/system-design/${encodeURIComponent(clientId)}`);
  return parseJson(res, 'Could not load system design scenarios.');
}

export async function submitSystemDesign({ scenarioId, design }) {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/system-design/${encodeURIComponent(clientId)}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenarioId, design }),
  });
  return parseJson(res, 'Failed to evaluate architecture design.');
}
