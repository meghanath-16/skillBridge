import { apiRequest, clientApiPath } from './apiClient';

export function fetchProjectsEval() {
  return apiRequest(clientApiPath('projects-eval'), {}, 'Could not load project evaluation tasks.');
}

export function runProjectTests({ taskId, code }) {
  return apiRequest(
    clientApiPath('projects-eval', '/run'),
    { method: 'POST', body: { taskId, code } },
    'Failed to run isolated project tests.',
  );
}

export function submitProjectEvaluation({ taskId, code, explanation }) {
  return apiRequest(
    clientApiPath('projects-eval', '/submit'),
    { method: 'POST', body: { taskId, code, explanation } },
    'Failed to evaluate project submission.',
  );
}

export function fetchSystemDesignData() {
  return apiRequest(clientApiPath('system-design'), {}, 'Could not load system design scenarios.');
}

export function submitSystemDesign({ scenarioId, design }) {
  return apiRequest(
    clientApiPath('system-design', '/submit'),
    { method: 'POST', body: { scenarioId, design } },
    'Failed to evaluate architecture design.',
  );
}
