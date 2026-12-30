import crypto from 'node:crypto';
import { Notification } from '../models/Notification.js';
import { cacheGet, cacheSet } from './redisClient.js';

export const DEFAULT_NOTIFICATION_PREFERENCES = {
  dailyRecommendations: true,
  assessmentReminders: true,
  revisionReminders: true,
  repoEvidenceAlerts: true,
  completionAlerts: true,
  weeklySummaries: true,
  maxPerDay: 4,
};

export const DEFAULT_LEARNING_GOAL = {
  weeklySessionsTarget: 4,
  dailyMinutesTarget: 35,
};

const TYPE_TO_PREF = {
  daily_recommendation: 'dailyRecommendations',
  assessment_reminder: 'assessmentReminders',
  revision_reminder: 'revisionReminders',
  repo_evidence: 'repoEvidenceAlerts',
  analysis_complete: 'completionAlerts',
  assessment_complete: 'completionAlerts',
  weekly_summary: 'weeklySummaries',
  goal_milestone: 'weeklySummaries',
};

function toDayKey(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function getIsoWeekKey(now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Computes real learning streaks, active day heatmap, and weekly goal attainment
 * purely from persisted MongoDB timestamps.
 */
export function computeConsistencyMetrics({
  profile = null,
  journey = null,
  attempts = [],
  projectEvaluations = [],
  systemDesignAttempts = [],
  repoAnalyses = [],
  vaultDocs = [],
  now = new Date(),
}) {
  const daySet = new Set();
  const addDate = (val) => {
    if (!val) return;
    const key = toDayKey(val);
    if (key) daySet.add(key);
  };

  for (const a of attempts) addDate(a.completedAt || a.createdAt);
  for (const p of projectEvaluations) addDate(p.completedAt || p.createdAt);
  for (const s of systemDesignAttempts) addDate(s.completedAt || s.createdAt);
  for (const r of repoAnalyses) addDate(r.analyzedAt || r.createdAt);
  for (const v of vaultDocs) addDate(v.uploadedAt || v.createdAt);
  for (const dest of journey?.destinations || []) {
    for (const m of dest.milestones || []) {
      if (m.status === 'completed') addDate(m.completedAt);
    }
  }
  for (const entry of journey?.learnedLog || []) {
    addDate(entry.date);
  }

  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const dayMs = 86400000;
  const todayKey = new Date(todayMs).toISOString().slice(0, 10);
  const yesterdayKey = new Date(todayMs - dayMs).toISOString().slice(0, 10);

  // Current streak (continues if active today or yesterday)
  let currentStreak = 0;
  let cursorMs = daySet.has(todayKey)
    ? todayMs
    : daySet.has(yesterdayKey)
      ? todayMs - dayMs
      : null;

  while (cursorMs !== null) {
    const key = new Date(cursorMs).toISOString().slice(0, 10);
    if (daySet.has(key)) {
      currentStreak += 1;
      cursorMs -= dayMs;
    } else {
      break;
    }
  }

  // Longest streak across all recorded history
  const sortedDays = Array.from(daySet).sort();
  let longestStreak = 0;
  let run = 0;
  let prevMs = null;
  for (const key of sortedDays) {
    const ms = Date.parse(`${key}T00:00:00Z`);
    if (prevMs !== null && ms - prevMs === dayMs) run += 1;
    else run = 1;
    if (run > longestStreak) longestStreak = run;
    prevMs = ms;
  }

  // Last 14 days activity strip
  const last14Days = [];
  for (let i = 13; i >= 0; i -= 1) {
    const key = new Date(todayMs - i * dayMs).toISOString().slice(0, 10);
    last14Days.push({ date: key, active: daySet.has(key) });
  }

  // Weekly sessions completed (last 7 UTC calendar days including today)
  const weekCutoffMs = todayMs - 6 * dayMs;
  const weeklyActiveDays = sortedDays.filter((k) => Date.parse(`${k}T00:00:00Z`) >= weekCutoffMs).length;
  const weeklyAssessments = [
    ...attempts.map((a) => a.completedAt || a.createdAt),
    ...projectEvaluations.map((p) => p.completedAt || p.createdAt),
    ...systemDesignAttempts.map((s) => s.completedAt || s.createdAt),
  ].filter((d) => d && Date.parse(d) >= weekCutoffMs).length;

  const learningGoal = {
    weeklySessionsTarget: profile?.learningGoal?.weeklySessionsTarget || DEFAULT_LEARNING_GOAL.weeklySessionsTarget,
    dailyMinutesTarget: profile?.learningGoal?.dailyMinutesTarget || DEFAULT_LEARNING_GOAL.dailyMinutesTarget,
  };

  const weeklyCompleted = Math.max(weeklyActiveDays, weeklyAssessments);
  const lastAssessmentDates = [
    ...attempts.map((a) => a.completedAt || a.createdAt),
    ...projectEvaluations.map((p) => p.completedAt || p.createdAt),
    ...systemDesignAttempts.map((s) => s.completedAt || s.createdAt),
  ]
    .filter(Boolean)
    .map((d) => new Date(d).getTime())
    .sort((a, b) => b - a);

  const daysSinceLastAssessment = lastAssessmentDates.length > 0
    ? Math.floor((now.getTime() - lastAssessmentDates[0]) / dayMs)
    : null;

  return {
    currentStreak,
    longestStreak,
    totalActiveDays: daySet.size,
    weeklyActiveDays,
    weeklyCompleted,
    weeklyGoalTarget: learningGoal.weeklySessionsTarget,
    weeklyGoalProgressPct: Math.min(100, Math.round((weeklyCompleted / Math.max(1, learningGoal.weeklySessionsTarget)) * 100)),
    dailyMinutesTarget: learningGoal.dailyMinutesTarget,
    daysSinceLastAssessment,
    last14Days,
  };
}

export function resolvePreferences(profile) {
  return {
    ...DEFAULT_NOTIFICATION_PREFERENCES,
    ...(profile?.notificationPreferences || {}),
  };
}

export async function emitNotification({
  clientId,
  type,
  dedupeKey = '',
  priority = 'normal',
  title,
  body,
  actionLabel = 'Open',
  actionPath = '/dashboard',
  preferences = null,
  meta = {},
}) {
  if (!clientId || !type || !title || !body) return null;

  const prefs = preferences || DEFAULT_NOTIFICATION_PREFERENCES;
  const prefKey = TYPE_TO_PREF[type];
  if (prefKey && prefs[prefKey] === false) return null;

  // Enforce daily non-spam cap for proactive reminders (never block real completion alerts)
  const isProactive = ['daily_recommendation', 'assessment_reminder', 'revision_reminder', 'weekly_summary'].includes(type);
  if (isProactive) {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);
    const createdToday = await Notification.countDocuments({
      clientId,
      createdAt: { $gte: startOfDay },
      type: { $in: ['daily_recommendation', 'assessment_reminder', 'revision_reminder', 'weekly_summary'] },
    });
    if (createdToday >= (prefs.maxPerDay || 4)) return null;
  }

  try {
    const doc = await Notification.create({
      clientId,
      type,
      dedupeKey: dedupeKey || `${type}:${Date.now()}:${crypto.randomUUID().slice(0, 8)}`,
      priority,
      title: String(title).slice(0, 140),
      body: String(body).slice(0, 420),
      actionLabel: String(actionLabel).slice(0, 48),
      actionPath: String(actionPath).startsWith('/') ? actionPath : '/dashboard',
      meta,
    });
    return doc.toObject();
  } catch (err) {
    // Duplicate key means already notified in this period — suppress quietly
    if (err?.code === 11000) return null;
    throw err;
  }
}

/**
 * Generates restrained, strictly evidence-grounded proactive notifications.
 * Uses Redis throttle key when available so repeated page loads never run redundant writes.
 */
export async function generateConsistentLearningNotifications({
  clientId,
  profile,
  analytics,
  consistency,
}) {
  const throttleKey = `sb:notif-gen:${clientId}`;
  const checkedRecently = await cacheGet(throttleKey);
  if (checkedRecently) return [];

  const prefs = resolvePreferences(profile);
  const now = new Date();
  const todayKey = toDayKey(now);
  const weekKey = getIsoWeekKey(now);
  const created = [];

  // 1. Weekly progress summary (only when real activity exists)
  if (analytics?.periodSummaries?.weekly?.totalActivities > 0) {
    const w = analytics.periodSummaries.weekly;
    const note = await emitNotification({
      clientId,
      type: 'weekly_summary',
      dedupeKey: `weekly:${weekKey}`,
      priority: 'low',
      title: `Weekly summary — ${w.totalActivities} logged activit${w.totalActivities === 1 ? 'y' : 'ies'}`,
      body: w.avgScore !== null
        ? `Average evaluation score over the last 7 days: ${w.avgScore}% (${w.assessmentsCount} assessments). ${consistency.weeklyCompleted}/${consistency.weeklyGoalTarget} weekly sessions toward your goal.`
        : `${consistency.weeklyCompleted}/${consistency.weeklyGoalTarget} active sessions toward your weekly goal. Take one check to establish a score trend.`,
      actionLabel: 'View analytics',
      actionPath: '/analytics',
      preferences: prefs,
    });
    if (note) created.push(note);
  }

  // 2. Weak topic revision reminder (grounded in top recurring mistake or weak skill)
  const topMistake = analytics?.recurringMistakes?.[0];
  const weakestSkill = analytics?.strengthsAndWeaknesses?.weaknesses?.[0];
  if (topMistake || weakestSkill) {
    const topic = topMistake ? topMistake.label : weakestSkill.name;
    const slug = topic.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32);
    const note = await emitNotification({
      clientId,
      type: 'revision_reminder',
      dedupeKey: `rev:${weekKey}:${slug}`,
      priority: 'normal',
      title: `Revision focus: ${topic}`,
      body: topMistake
        ? `Flagged ${topMistake.count}× across your recent evaluations. Walk through it interactively with the AI Tutor before re-testing.`
        : `Current evidence flags ${topic} as needing focus. Review prerequisites or practice with a targeted exercise.`,
      actionLabel: 'Open tutor',
      actionPath: '/tutor',
      preferences: prefs,
      meta: { topic },
    });
    if (note) created.push(note);
  }

  // 3. Assessment reminder (only if unassessed or >= 4 days quiet)
  const shouldRemindAssess =
    consistency.daysSinceLastAssessment === null || consistency.daysSinceLastAssessment >= 4;
  if (shouldRemindAssess) {
    const bucket = Math.floor(now.getTime() / (3 * 86400000));
    const note = await emitNotification({
      clientId,
      type: 'assessment_reminder',
      dedupeKey: `assess_rem:${bucket}`,
      priority: 'normal',
      title: consistency.daysSinceLastAssessment === null
        ? 'Establish your first evidence baseline'
        : `${consistency.daysSinceLastAssessment} days since your last check`,
      body: consistency.daysSinceLastAssessment === null
        ? 'Complete one Knowledge, DSA, or Practical Project evaluation so SkillBridge can replace estimates with verified evidence.'
        : 'A quick assessment check locks in recent study and keeps your competency confidence accurate.',
      actionLabel: 'Open assessments',
      actionPath: '/assess',
      preferences: prefs,
    });
    if (note) created.push(note);
  }

  // 4. Daily learning recommendation (deduped once per calendar day)
  const topAction = analytics?.nextActions?.[0];
  if (topAction) {
    const note = await emitNotification({
      clientId,
      type: 'daily_recommendation',
      dedupeKey: `daily:${todayKey}`,
      priority: 'low',
      title: `Today's focus (${consistency.dailyMinutesTarget} min): ${topAction.title}`,
      body: topAction.reason,
      actionLabel: topAction.actionLabel || 'Start now',
      actionPath: topAction.path || '/learn',
      preferences: prefs,
    });
    if (note) created.push(note);
  }

  await cacheSet(throttleKey, { checkedAt: now.toISOString() }, 900);
  return created;
}
