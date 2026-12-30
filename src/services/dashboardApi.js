import {
  getOrCreateClientId,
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
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_JOURNEY_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocalJourney(journey) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_JOURNEY_KEY, JSON.stringify(journey));
  } catch {
    // Ignore quota issues.
  }
}

export async function fetchDashboardPayload() {
  const clientId = getOrCreateClientId();

  // Attempt live Express + MongoDB backend first
  try {
    const res = await fetch(`/api/dashboard/${encodeURIComponent(clientId)}`);
    if (res.ok) {
      const json = await res.json();
      saveCompletedLocalProfile({ ...json.profile, persistedIn: 'mongodb' });
      saveLocalJourney(json.journey);
      return { ...json, persistedIn: 'mongodb' };
    }
  } catch {
    // Backend unavailable — proceed cleanly with local preview if user completed onboarding locally.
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
    const res = await fetch(
      `/api/journey/${encodeURIComponent(clientId)}/milestones/${encodeURIComponent(milestoneId)}/toggle`,
      { method: 'POST' },
    );
    if (res.ok) {
      const json = await res.json();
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
    const res = await fetch(
      `/api/journey/${encodeURIComponent(clientId)}/destinations/${encodeURIComponent(destinationId)}/assess`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outcome }),
      },
    );
    if (res.ok) {
      const json = await res.json();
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
    const res = await fetch(`/api/journey/${encodeURIComponent(clientId)}/learned-log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, note, goalTag }),
    });
    if (res.ok) {
      const json = await res.json();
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
