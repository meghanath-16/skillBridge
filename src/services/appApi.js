import {
  apiRequest,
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
import { fetchDashboardPayload } from './dashboardApi';
import {
  ASSESSMENT_SUITE,
  CAREER_CATALOG,
  LEARNING_MODULES,
  analyzeJobDescription,
  buildSkillAnalysis,
  gradeAssessment,
} from '../../server/services/curriculumData.js';

const LEARNING_KEY = 'skillbridge_learning_items_v1';
const ATTEMPTS_KEY = 'skillbridge_assessment_attempts_v1';
const MATCH_KEY = 'skillbridge_job_matches_v1';

// Careers
export async function fetchCareers() {
  const remote = await tryApiRequest(clientApiPath('careers'));
  if (remote) return { ...remote, persistedIn: 'mongodb' };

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
  const json = await tryApiRequest(clientApiPath('careers', '/select'), {
    method: 'POST',
    body: { careerId },
  });
  if (json) {
    saveCompletedLocalProfile({ ...json.profile, persistedIn: 'mongodb' });
    return { ...json, persistedIn: 'mongodb' };
  }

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
    const localJourney = readStorageJson('skillbridge_journey_v1', null);
    if (localJourney) {
      localJourney.targetCareer = selected.title;
      writeStorageJson('skillbridge_journey_v1', localJourney);
    }
    return { targetCareer: selected.title, persistedIn: 'local_preview' };
  }
  return { targetCareer: selected?.title || '', persistedIn: 'local_preview' };
}

// Skill Analysis
export async function fetchSkillAnalysis() {
  const json = await tryApiRequest(clientApiPath('skills'));
  if (json) {
    const profile = loadCompletedLocalProfile();
    return { ...json, userName: profile?.name || '', persistedIn: 'mongodb' };
  }

  const dashboard = await fetchDashboardPayload();
  if (!dashboard) return null;
  return {
    targetCareer: dashboard.journey.targetCareer,
    userName: dashboard.profile.name || '',
    ...buildSkillAnalysis(dashboard.profile, dashboard.journey),
    persistedIn: 'local_preview',
  };
}

// Learning Experience
export async function fetchLearningData() {
  const remote = await tryApiRequest(clientApiPath('learning'));
  if (remote) return { ...remote, persistedIn: 'mongodb' };

  return {
    modules: LEARNING_MODULES,
    completedItemIds: readStorageJson(LEARNING_KEY, []),
    persistedIn: 'local_preview',
  };
}

export async function toggleLearningItem(itemId, currentCompleted) {
  const json = await tryApiRequest(clientApiPath('learning', '/toggle-item'), {
    method: 'POST',
    body: { itemId },
  });
  if (json) return json.completedItemIds;

  const set = new Set(currentCompleted);
  if (set.has(itemId)) set.delete(itemId);
  else set.add(itemId);
  const next = Array.from(set);
  writeStorageJson(LEARNING_KEY, next);
  return next;
}

// Assessments
export async function fetchAssessmentsData() {
  const profile = loadCompletedLocalProfile();
  const remote = await tryApiRequest(clientApiPath('assessments'));
  if (remote) return { ...remote, userName: profile?.name || '', persistedIn: 'mongodb' };

  return {
    activeAssessment: ASSESSMENT_SUITE,
    attempts: readStorageJson(ATTEMPTS_KEY, []),
    userName: profile?.name || '',
    persistedIn: 'local_preview',
  };
}

export async function submitAssessmentAnswers(answers) {
  const json = await tryApiRequest(clientApiPath('assessments', '/submit'), {
    method: 'POST',
    body: { answers },
  });
  if (json) return { attempt: json.attempt, persistedIn: 'mongodb' };

  const graded = {
    ...gradeAssessment(ASSESSMENT_SUITE, answers),
    _id: `att_${Date.now()}`,
    completedAt: new Date().toISOString(),
  };
  const existing = readStorageJson(ATTEMPTS_KEY, []);
  writeStorageJson(ATTEMPTS_KEY, [graded, ...existing].slice(0, 12));
  return { attempt: graded, persistedIn: 'local_preview' };
}

// Job Matching
export async function fetchJobMatchHistory() {
  const profile = loadCompletedLocalProfile();
  const remote = await tryApiRequest(clientApiPath('match', '/history'));
  if (remote) return { ...remote, userName: profile?.name || '', persistedIn: 'mongodb' };

  return {
    history: readStorageJson(MATCH_KEY, []),
    userName: profile?.name || '',
    persistedIn: 'local_preview',
  };
}

export async function runJobMatchAnalysis(payload) {
  const json = await tryApiRequest(clientApiPath('match', '/analyze'), {
    method: 'POST',
    body: payload,
  });
  if (json) return { report: json.report, persistedIn: 'mongodb' };

  const profile = loadCompletedLocalProfile();
  const report = {
    ...analyzeJobDescription(
      { text: payload.description, roleTitle: payload.roleTitle, company: payload.company },
      profile?.skills || [],
    ),
    _id: `jd_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  const existing = readStorageJson(MATCH_KEY, []);
  writeStorageJson(MATCH_KEY, [report, ...existing].slice(0, 10));
  return { report, persistedIn: 'local_preview' };
}

// Analytics (strictly persisted records — returns null on 404)
export async function fetchAnalyticsData() {
  try {
    const data = await apiRequest(
      clientApiPath('analytics'),
      {},
      'Analytics require a live SkillBridge server connection.',
    );
    return { ...data, persistedIn: 'mongodb' };
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

// Profile Management
export async function fetchFullProfile() {
  const remote = await tryApiRequest(clientApiPath('profile'));
  if (remote) return { ...remote, persistedIn: 'mongodb' };

  const profile = loadCompletedLocalProfile();
  return profile ? { profile, persistedIn: 'local_preview' } : null;
}

export async function saveFullProfile(nextProfile) {
  const clientId = getOrCreateClientId();
  const json = await tryApiRequest(clientApiPath('profile', '', clientId), {
    method: 'PUT',
    body: nextProfile,
  });
  if (json) {
    saveCompletedLocalProfile({ ...json.profile, persistedIn: 'mongodb' });
    return { profile: json.profile, persistedIn: 'mongodb' };
  }

  const merged = { ...nextProfile, clientId, updatedAt: new Date().toISOString() };
  saveCompletedLocalProfile(merged);
  return { profile: merged, persistedIn: 'local_preview' };
}

export async function processResumeWithApi({ filename, resumeText }) {
  const clientId = getOrCreateClientId();
  const json = await tryApiRequest(clientApiPath('resume', '/process', clientId), {
    method: 'POST',
    body: { filename, resumeText },
  });
  if (json) {
    saveCompletedLocalProfile({ ...json.profile, persistedIn: 'mongodb' });
    return json;
  }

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
