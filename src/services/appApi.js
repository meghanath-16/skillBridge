import {
  getOrCreateClientId,
  loadCompletedLocalProfile,
  saveCompletedLocalProfile,
} from './onboardingApi';
import {
  fetchDashboardPayload,
} from './dashboardApi';
import {
  ASSESSMENT_SUITE,
  CAREER_CATALOG,
  LEARNING_MODULES,
  analyzeJobDescription,
  buildSkillAnalysis,
  gradeAssessment,
} from '../../server/services/curriculumData.js';
import { computeDashboardSummary } from '../utils/journeyEngine';

const LEARNING_KEY = 'skillbridge_learning_items_v1';
const ATTEMPTS_KEY = 'skillbridge_assessment_attempts_v1';
const MATCH_KEY = 'skillbridge_job_matches_v1';

function readJson(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota issues.
  }
}

// 1. Careers
export async function fetchCareers() {
  const clientId = getOrCreateClientId();
  try {
    const res = await fetch(`/api/careers/${encodeURIComponent(clientId)}`);
    if (res.ok) return { ...(await res.json()), persistedIn: 'mongodb' };
  } catch { /* fallback below */ }

  const dashboard = await fetchDashboardPayload();
  const profile = dashboard?.profile || loadCompletedLocalProfile();
  const userSkills = new Map((profile?.skills || []).map((s) => [s.name.toLowerCase(), s]));
  const targetCareer = dashboard?.journey?.targetCareer || profile?.idealFuture?.targetRoles?.[0] || '';

  return {
    targetCareer,
    userName: profile?.name || '',
    persistedIn: 'local_preview',
    careers: CAREER_CATALOG.map((c) => ({
      ...c,
      overlapSkills: c.requiredSkills.filter((r) => userSkills.has(r.toLowerCase())),
      missingSkills: c.requiredSkills.filter((r) => !userSkills.has(r.toLowerCase())),
      isCurrentTarget: targetCareer.toLowerCase() === c.title.toLowerCase(),
    })),
  };
}

export async function selectTargetCareer(careerId) {
  const clientId = getOrCreateClientId();
  try {
    const res = await fetch(`/api/careers/${encodeURIComponent(clientId)}/select`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ careerId }),
    });
    if (res.ok) {
      const json = await res.json();
      saveCompletedLocalProfile({ ...json.profile, persistedIn: 'mongodb' });
      return { ...json, persistedIn: 'mongodb' };
    }
  } catch { /* fallback below */ }

  const selected = CAREER_CATALOG.find((c) => c.id === careerId);
  const profile = loadCompletedLocalProfile();
  if (profile && selected) {
    const next = {
      ...profile,
      idealFuture: {
        ...(profile.idealFuture || {}),
        targetRoles: [selected.title, ...(profile.idealFuture?.targetRoles || []).filter((r) => r !== selected.title)].slice(0, 3),
      },
      startingProfile: profile.startingProfile
        ? { ...profile.startingProfile, horizonLabel: selected.title }
        : undefined,
    };
    saveCompletedLocalProfile(next);
    const localJourney = readJson('skillbridge_journey_v1', null);
    if (localJourney) {
      localJourney.targetCareer = selected.title;
      writeJson('skillbridge_journey_v1', localJourney);
    }
    return { targetCareer: selected.title, persistedIn: 'local_preview' };
  }
  return { targetCareer: selected?.title || '', persistedIn: 'local_preview' };
}

// 2. Skill Analysis
export async function fetchSkillAnalysis() {
  const clientId = getOrCreateClientId();
  try {
    const res = await fetch(`/api/skills/${encodeURIComponent(clientId)}`);
    if (res.ok) {
      const json = await res.json();
      const profile = loadCompletedLocalProfile();
      return { ...json, userName: profile?.name || '', persistedIn: 'mongodb' };
    }
  } catch { /* fallback below */ }

  const dashboard = await fetchDashboardPayload();
  if (!dashboard) return null;
  return {
    targetCareer: dashboard.journey.targetCareer,
    userName: dashboard.profile.name || '',
    ...buildSkillAnalysis(dashboard.profile, dashboard.journey),
    persistedIn: 'local_preview',
  };
}

// 3. Learning Experience
export async function fetchLearningData() {
  const clientId = getOrCreateClientId();
  try {
    const res = await fetch(`/api/learning/${encodeURIComponent(clientId)}`);
    if (res.ok) return { ...(await res.json()), persistedIn: 'mongodb' };
  } catch { /* fallback below */ }

  return {
    modules: LEARNING_MODULES,
    completedItemIds: readJson(LEARNING_KEY, []),
    persistedIn: 'local_preview',
  };
}

export async function toggleLearningItem(itemId, currentCompleted) {
  const clientId = getOrCreateClientId();
  try {
    const res = await fetch(`/api/learning/${encodeURIComponent(clientId)}/toggle-item`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId }),
    });
    if (res.ok) return (await res.json()).completedItemIds;
  } catch { /* fallback below */ }

  const set = new Set(currentCompleted);
  if (set.has(itemId)) set.delete(itemId);
  else set.add(itemId);
  const next = Array.from(set);
  writeJson(LEARNING_KEY, next);
  return next;
}

// 4. Assessments
export async function fetchAssessmentsData() {
  const clientId = getOrCreateClientId();
  const profile = loadCompletedLocalProfile();
  try {
    const res = await fetch(`/api/assessments/${encodeURIComponent(clientId)}`);
    if (res.ok) return { ...(await res.json()), userName: profile?.name || '', persistedIn: 'mongodb' };
  } catch { /* fallback below */ }

  return {
    activeAssessment: ASSESSMENT_SUITE,
    attempts: readJson(ATTEMPTS_KEY, []),
    userName: profile?.name || '',
    persistedIn: 'local_preview',
  };
}

export async function submitAssessmentAnswers(answers) {
  const clientId = getOrCreateClientId();
  try {
    const res = await fetch(`/api/assessments/${encodeURIComponent(clientId)}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers }),
    });
    if (res.ok) return { attempt: (await res.json()).attempt, persistedIn: 'mongodb' };
  } catch { /* fallback below */ }

  const graded = {
    ...gradeAssessment(ASSESSMENT_SUITE, answers),
    _id: `att_${Date.now()}`,
    completedAt: new Date().toISOString(),
  };
  const existing = readJson(ATTEMPTS_KEY, []);
  writeJson(ATTEMPTS_KEY, [graded, ...existing].slice(0, 12));
  return { attempt: graded, persistedIn: 'local_preview' };
}

// 5. Job Matching
export async function fetchJobMatchHistory() {
  const clientId = getOrCreateClientId();
  const profile = loadCompletedLocalProfile();
  try {
    const res = await fetch(`/api/match/${encodeURIComponent(clientId)}/history`);
    if (res.ok) return { ...(await res.json()), userName: profile?.name || '', persistedIn: 'mongodb' };
  } catch { /* fallback below */ }

  return {
    history: readJson(MATCH_KEY, []),
    userName: profile?.name || '',
    persistedIn: 'local_preview',
  };
}

export async function runJobMatchAnalysis(payload) {
  const clientId = getOrCreateClientId();
  try {
    const res = await fetch(`/api/match/${encodeURIComponent(clientId)}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) return { report: (await res.json()).report, persistedIn: 'mongodb' };
  } catch { /* fallback below */ }

  const profile = loadCompletedLocalProfile();
  const report = {
    ...analyzeJobDescription(
      { text: payload.description, roleTitle: payload.roleTitle, company: payload.company },
      profile?.skills || [],
    ),
    _id: `jd_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  const existing = readJson(MATCH_KEY, []);
  writeJson(MATCH_KEY, [report, ...existing].slice(0, 10));
  return { report, persistedIn: 'local_preview' };
}

// 6. Analytics (strictly persisted MongoDB records — zero fabricated local stats)
export async function fetchAnalyticsData() {
  const clientId = getOrCreateClientId();
  const res = await fetch(`/api/analytics/${encodeURIComponent(clientId)}`);
  if (res.status === 404) return null;
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json.error || 'Analytics require a live SkillBridge server connection.');
  }
  const data = await res.json();
  return { ...data, persistedIn: 'mongodb' };
}

// 7. Profile
export async function fetchFullProfile() {
  const clientId = getOrCreateClientId();
  try {
    const res = await fetch(`/api/profile/${encodeURIComponent(clientId)}`);
    if (res.ok) return { ...(await res.json()), persistedIn: 'mongodb' };
  } catch { /* fallback below */ }

  const profile = loadCompletedLocalProfile();
  return profile ? { profile, persistedIn: 'local_preview' } : null;
}

export async function saveFullProfile(nextProfile) {
  const clientId = getOrCreateClientId();
  try {
    const res = await fetch(`/api/profile/${encodeURIComponent(clientId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextProfile),
    });
    if (res.ok) {
      const json = await res.json();
      saveCompletedLocalProfile({ ...json.profile, persistedIn: 'mongodb' });
      return { profile: json.profile, persistedIn: 'mongodb' };
    }
  } catch { /* fallback below */ }

  const merged = { ...nextProfile, clientId, updatedAt: new Date().toISOString() };
  saveCompletedLocalProfile(merged);
  return { profile: merged, persistedIn: 'local_preview' };
}

export async function processResumeWithApi({ filename, resumeText }) {
  const clientId = getOrCreateClientId();
  try {
    const res = await fetch(`/api/resume/${encodeURIComponent(clientId)}/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename, resumeText }),
    });
    if (res.ok) {
      const json = await res.json();
      saveCompletedLocalProfile({ ...json.profile, persistedIn: 'mongodb' });
      return json;
    }
  } catch { /* fallback below */ }

  const profile = loadCompletedLocalProfile();
  const analyzed = analyzeJobDescription({ text: resumeText }, []);
  const extracted = analyzed.missingSkills.map((m) => ({ name: m.name, proficiency: 'working' }));
  const map = new Map((profile?.skills || []).map((s) => [s.name.toLowerCase(), s]));
  for (const sk of extracted) {
    if (!map.has(sk.name.toLowerCase())) map.set(sk.name.toLowerCase(), sk);
  }
  const updated = {
    ...(profile || { clientId, skills: [] }),
    skills: Array.from(map.values()),
    resume: { filename: filename || 'resume.txt', summary: resumeText.slice(0, 420), updatedAt: new Date().toISOString() },
  };
  saveCompletedLocalProfile(updated);
  return {
    profile: updated,
    extractedSkills: extracted,
    extractedCount: extracted.length,
    aiSource: 'deterministic_fallback',
    persistedIn: 'local_preview',
  };
}
