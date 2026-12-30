import {
  clientApiPath,
  getOrCreateClientId,
  readStorageJson,
  tryApiRequest,
  writeStorageJson,
} from './apiClient';
import {
  loadCompletedLocalProfile,
  saveCompletedLocalProfile,
} from './onboardingApi';
import {
  computeDashboardSummary,
  generateCareerJourney,
  recordLocalAssessment,
  toggleLocalMilestone,
} from '../utils/journeyEngine';

const LOCAL_JOURNEY_KEY = 'skillbridge_journey_v1';

function loadLocalJourney() {
  return readStorageJson(LOCAL_JOURNEY_KEY, null);
}

function saveLocalJourney(journey) {
  writeStorageJson(LOCAL_JOURNEY_KEY, journey);
}

export async function fetchDashboardPayload() {
  const json = await tryApiRequest(clientApiPath('dashboard'));
  if (json) {
    saveCompletedLocalProfile({ ...json.profile, persistedIn: 'mongodb' });
    saveLocalJourney(json.journey);
    return { ...json, persistedIn: 'mongodb' };
  }

  const localProfile = loadCompletedLocalProfile();
  if (!localProfile) return null;

  let journey = loadLocalJourney();
  if (!journey || journey.clientId !== localProfile.clientId) {
    journey = generateCareerJourney(localProfile);
    saveLocalJourney(journey);
  }

  return {
    profile: localProfile,
    journey,
    summary: computeDashboardSummary(localProfile, journey),
    persistedIn: 'local_preview',
  };
}

export async function toggleMilestone(currentPayload, milestoneId) {
  const clientId = currentPayload.profile.clientId || getOrCreateClientId();

  if (currentPayload.persistedIn === 'mongodb') {
    const json = await tryApiRequest(
      clientApiPath('journey', `/milestones/${encodeURIComponent(milestoneId)}/toggle`, clientId),
      { method: 'POST' },
    );
    if (json) {
      saveCompletedLocalProfile({ ...json.profile, persistedIn: 'mongodb' });
      saveLocalJourney(json.journey);
      return { ...json, persistedIn: 'mongodb' };
    }
  }

  const updated = toggleLocalMilestone(
    currentPayload.profile,
    currentPayload.journey,
    milestoneId,
  );
  saveCompletedLocalProfile(updated.profile);
  saveLocalJourney(updated.journey);
  return { ...updated, persistedIn: 'local_preview' };
}

export async function submitDestinationAssessment(currentPayload, destinationId, outcome) {
  const clientId = currentPayload.profile.clientId || getOrCreateClientId();

  if (currentPayload.persistedIn === 'mongodb') {
    const json = await tryApiRequest(
      clientApiPath('journey', `/destinations/${encodeURIComponent(destinationId)}/assess`, clientId),
      { method: 'POST', body: { outcome } },
    );
    if (json) {
      saveLocalJourney(json.journey);
      return { ...json, persistedIn: 'mongodb' };
    }
  }

  const updated = recordLocalAssessment(
    currentPayload.profile,
    currentPayload.journey,
    destinationId,
    outcome,
  );
  saveLocalJourney(updated.journey);
  return { ...updated, persistedIn: 'local_preview' };
}

export async function addLearnedLogEntry(currentPayload, { topic, note, goalTag }) {
  const clientId = currentPayload.profile.clientId || getOrCreateClientId();

  if (currentPayload.persistedIn === 'mongodb') {
    const json = await tryApiRequest(
      clientApiPath('journey', '/learned-log', clientId),
      { method: 'POST', body: { topic, note, goalTag } },
    );
    if (json) {
      const nextJourney = { ...currentPayload.journey, learnedLog: json.learnedLog };
      saveLocalJourney(nextJourney);
      return { ...currentPayload, journey: nextJourney };
    }
  }

  const entry = {
    id: `lrn_${Date.now()}`,
    topic: String(topic || '').trim(),
    note: String(note || '').trim(),
    goalTag: goalTag || currentPayload.journey.targetCareer,
    date: new Date().toISOString(),
  };
  const nextJourney = {
    ...currentPayload.journey,
    learnedLog: [entry, ...(currentPayload.journey.learnedLog || [])].slice(0, 60),
  };
  saveLocalJourney(nextJourney);
  return { ...currentPayload, journey: nextJourney };
}
