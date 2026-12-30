import {
  buildCareerReadinessReport,
  buildDetailedSkillIntelligence,
} from './skillAndCareerIntelligence.js';
import { computeDashboardSummary } from './journeyGenerator.js';
import { computeConsistencyMetrics } from './notificationService.js';

function average(nums) {
  const valid = nums.filter((n) => typeof n === 'number' && Number.isFinite(n));
  if (valid.length === 0) return null;
  return Math.round(valid.reduce((a, b) => a + b, 0) / valid.length);
}

function compareLatest(items, scoreGetter, dateGetter = (x) => x.completedAt || x.createdAt) {
  if (!Array.isArray(items) || items.length === 0) {
    return { count: 0, latest: null, previous: null, delta: null };
  }
  const sorted = [...items].sort((a, b) => new Date(dateGetter(a)) - new Date(dateGetter(b)));
  const latestItem = sorted[sorted.length - 1];
  const prevItem = sorted.length >= 2 ? sorted[sorted.length - 2] : null;
  const latest = scoreGetter(latestItem);
  const previous = prevItem ? scoreGetter(prevItem) : null;
  return {
    count: sorted.length,
    latest,
    previous,
    delta: previous !== null && latest !== null ? latest - previous : null,
    latestAt: dateGetter(latestItem),
    latestTitle: latestItem.title || '',
  };
}

function aggregateRecurringMistakes({
  attempts = [],
  projectEvaluations = [],
  systemDesignAttempts = [],
  competencyProfile = null,
}) {
  const counts = new Map();

  const record = (rawLabel, source, skillHint = '') => {
    const label = String(rawLabel || '').trim();
    if (!label || label.length < 3) return;
    const key = label.toLowerCase();
    if (!counts.has(key)) {
      counts.set(key, {
        label,
        count: 0,
        sources: [],
        skillHint: skillHint || '',
        recommendedPath: '/tutor',
      });
    }
    const entry = counts.get(key);
    entry.count += 1;
    if (source && !entry.sources.includes(source)) {
      entry.sources.push(source);
    }
    if (skillHint && !entry.skillHint) entry.skillHint = skillHint;
  };

  for (const att of attempts) {
    for (const r of att.results || []) {
      if (r && r.correct === false) {
        const label = r.skill ? `${r.skill} (${String(r.type || 'check').replace(/_/g, ' ')})` : r.type;
        record(label, att.title, r.skill || '');
      }
    }
    for (const w of att.weaknesses || []) {
      record(w, att.title);
    }
  }

  for (const p of projectEvaluations) {
    for (const f of p.securityFindings || []) {
      record(f, `Project: ${p.title}`);
    }
    for (const g of p.understandingGaps || []) {
      record(g, `Project: ${p.title}`);
    }
  }

  for (const sd of systemDesignAttempts) {
    for (const dom of sd.missingDomains || []) {
      record(`System design: ${dom}`, sd.title, 'System Architecture');
    }
  }

  for (const cw of competencyProfile?.weaknesses || []) {
    record(cw.label, cw.source || cw.competency || 'Competency profile', cw.competency || '');
  }

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 12);
}

function computeWindowSummary({ events, scores, days, now }) {
  const dayMs = 86400000;
  const endMs = now.getTime();
  const startMs = endMs - days * dayMs;
  const prevStartMs = startMs - days * dayMs;

  const currentEvents = events.filter((e) => {
    const t = new Date(e.date).getTime();
    return t >= startMs && t <= endMs;
  });
  const previousEvents = events.filter((e) => {
    const t = new Date(e.date).getTime();
    return t >= prevStartMs && t < startMs;
  });

  const currentScores = scores.filter((s) => {
    const t = new Date(s.date).getTime();
    return t >= startMs && t <= endMs;
  }).map((s) => s.score);
  const previousScores = scores.filter((s) => {
    const t = new Date(s.date).getTime();
    return t >= prevStartMs && t < startMs;
  }).map((s) => s.score);

  const avgScore = average(currentScores);
  const prevAvgScore = average(previousScores);

  return {
    days,
    totalActivities: currentEvents.length,
    previousActivities: previousEvents.length,
    assessmentsCount: currentScores.length,
    avgScore,
    scoreDelta: avgScore !== null && prevAvgScore !== null ? avgScore - prevAvgScore : null,
  };
}

/**
 * Prompt 10 — Builds the full personal technical development analytics payload
 * strictly from real persisted MongoDB records. Zero fake charts or fabricated stats.
 */
export function buildPersonalAnalyticsPayload({
  profile,
  journey,
  competencyProfile = null,
  attempts = [],
  projectEvaluations = [],
  systemDesignAttempts = [],
  repoAnalyses = [],
  vaultDocs = [],
  now = new Date(),
}) {
  const summary = computeDashboardSummary(profile, journey);
  const skillIntel = buildDetailedSkillIntelligence({
    profile,
    repoAnalyses,
    attempts,
    competencyProfile,
    journey,
  });

  // Enrich skills with Project Evaluation + System Design evidence
  const skillByKey = new Map(skillIntel.skills.map((s) => [s.name.toLowerCase(), s]));
  for (const pe of projectEvaluations) {
    const key = 'practical implementation';
    if (!skillByKey.has(key)) {
      const entry = {
        name: 'Practical Implementation',
        evidenceState: pe.overallScore >= 80 ? 'independently_demonstrated' : 'implemented',
        proficiency: pe.overallScore,
        confidence: projectEvaluations.length >= 2 ? 'high' : 'moderate',
        sources: [`Project Eval: ${pe.title} (${pe.difficulty})`],
        assessmentPerformance: pe.overallScore,
        weaknesses: [...(pe.securityFindings || []), ...(pe.understandingGaps || [])].slice(0, 3),
        improvementDelta: 0,
        recommendedAction: { label: 'Iterate on project task', path: '/assess' },
      };
      skillIntel.skills.push(entry);
      skillByKey.set(key, entry);
    } else {
      const e = skillByKey.get(key);
      const src = `Project Eval: ${pe.title}`;
      if (!e.sources.includes(src)) e.sources.push(src);
      e.assessmentPerformance = e.assessmentPerformance === null
        ? pe.overallScore
        : Math.round((e.assessmentPerformance + pe.overallScore) / 2);
      if (pe.overallScore >= 80) e.evidenceState = 'independently_demonstrated';
    }
  }

  for (const sd of systemDesignAttempts) {
    const key = 'system architecture';
    if (!skillByKey.has(key)) {
      const entry = {
        name: 'System Architecture',
        evidenceState: sd.overallScore >= 75 ? 'assessment_verified' : 'detected',
        proficiency: sd.overallScore,
        confidence: systemDesignAttempts.length >= 2 ? 'high' : 'moderate',
        sources: [`System Design: ${sd.title}`],
        assessmentPerformance: sd.overallScore,
        weaknesses: (sd.missingDomains || []).slice(0, 3).map((d) => `Missing domain: ${d}`),
        improvementDelta: 0,
        recommendedAction: { label: 'Review architecture gaps', path: '/assess' },
      };
      skillIntel.skills.push(entry);
      skillByKey.set(key, entry);
    }
  }

  const careerReadiness = buildCareerReadinessReport({
    skillIntelligence: skillIntel,
    profile,
  });

  // Track histories
  const knowledgeHistory = attempts
    .filter((a) => a.track === 'knowledge')
    .sort((a, b) => new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt))
    .map((a) => ({
      id: a._id,
      title: a.title,
      difficulty: a.difficulty,
      score: a.score,
      total: a.total,
      percent: a.percent,
      aiSource: a.aiSource,
      weaknesses: a.weaknesses || [],
      completedAt: a.completedAt || a.createdAt,
    }));

  const dsaHistory = attempts
    .filter((a) => a.track === 'algorithm')
    .sort((a, b) => new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt))
    .map((a) => ({
      id: a._id,
      title: a.title,
      difficulty: a.difficulty,
      score: a.score,
      total: a.total,
      percent: a.percent,
      estimatedTime: a.complexityReport?.estimatedTime || '',
      estimatedSpace: a.complexityReport?.estimatedSpace || '',
      runtimeMs: a.complexityReport?.runtimeMs || 0,
      completedAt: a.completedAt || a.createdAt,
    }));

  const devAttemptHistory = attempts
    .filter((a) => a.track === 'development')
    .sort((a, b) => new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt))
    .map((a) => ({
      id: a._id,
      kind: 'assessment',
      title: a.title,
      difficulty: a.difficulty,
      percent: a.percent,
      dimensions: a.evaluationDimensions || {},
      completedAt: a.completedAt || a.createdAt,
    }));

  const projectHistory = [...projectEvaluations]
    .sort((a, b) => new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt))
    .map((p) => ({
      id: p._id,
      kind: 'project',
      title: p.title,
      difficulty: p.difficulty,
      iteration: p.iteration,
      percent: p.overallScore,
      dimensions: p.dimensions || {},
      securityFindings: p.securityFindings || [],
      understandingGaps: p.understandingGaps || [],
      completedAt: p.completedAt || p.createdAt,
    }));

  const systemDesignHistory = [...systemDesignAttempts]
    .sort((a, b) => new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt))
    .map((s) => ({
      id: s._id,
      title: s.title,
      overallScore: s.overallScore,
      scores: s.scores || {},
      coveredCount: (s.coveredDomains || []).length,
      missingDomains: s.missingDomains || [],
      aiSource: s.aiSource,
      completedAt: s.completedAt || s.createdAt,
    }));

  // Recurring mistakes
  const recurringMistakes = aggregateRecurringMistakes({
    attempts,
    projectEvaluations,
    systemDesignAttempts,
    competencyProfile,
  });

  // Attach related mistakes directly to each skill for interactive click drill-down
  const enrichedSkills = skillIntel.skills.map((sk) => {
    const skKey = sk.name.toLowerCase();
    const relatedMistakes = recurringMistakes.filter(
      (m) =>
        m.skillHint.toLowerCase() === skKey ||
        m.label.toLowerCase().includes(skKey) ||
        (skKey.includes('architecture') && m.label.toLowerCase().includes('system design')),
    );
    return {
      ...sk,
      relatedMistakes,
      exercises: [
        sk.recommendedAction,
        { label: `Ask Tutor about ${sk.name}`, path: '/tutor' },
        { label: 'Practice in Assessment Studio', path: '/assess' },
      ],
    };
  });

  // Strengths vs Weaknesses
  const strengths = enrichedSkills
    .filter((s) => s.evidenceState === 'independently_demonstrated' || s.evidenceState === 'assessment_verified' || s.evidenceState === 'comprehension_verified' || (s.assessmentPerformance !== null && s.assessmentPerformance >= 75))
    .slice(0, 6);

  const weaknesses = enrichedSkills
    .filter((s) => s.weaknesses.length > 0 || s.relatedMistakes.length > 0 || (s.assessmentPerformance !== null && s.assessmentPerformance < 65) || s.evidenceState === 'detected')
    .sort((a, b) => (a.assessmentPerformance ?? 40) - (b.assessmentPerformance ?? 40))
    .slice(0, 6);

  // Unified chronological score points for readiness plot & period summaries
  const scoreEvents = [
    ...attempts.map((a) => ({ label: a.title, track: a.track, score: a.percent, date: a.completedAt || a.createdAt })),
    ...projectEvaluations.map((p) => ({ label: `${p.title} (Iter ${p.iteration})`, track: 'project', score: p.overallScore, date: p.completedAt || p.createdAt })),
    ...systemDesignAttempts.map((s) => ({ label: s.title, track: 'system_design', score: s.overallScore, date: s.completedAt || s.createdAt })),
  ].sort((a, b) => new Date(a.date) - new Date(b.date));

  const activityEvents = [
    ...scoreEvents,
    ...repoAnalyses.map((r) => ({ label: `Analyzed ${r.repoName}`, track: 'github', date: r.analyzedAt || r.createdAt })),
    ...vaultDocs.map((v) => ({ label: `Uploaded ${v.title}`, track: 'vault', date: v.uploadedAt || v.createdAt })),
    ...((journey?.destinations || []).flatMap((d) =>
      (d.milestones || []).filter((m) => m.status === 'completed' && m.completedAt).map((m) => ({
        label: `Milestone: ${m.title}`,
        track: 'milestone',
        date: m.completedAt,
      })),
    )),
  ].sort((a, b) => new Date(b.date) - new Date(a.date));

  const overallCompScore = average(Object.values(skillIntel.dimensions));
  const hasAssessmentHistory = scoreEvents.length > 0;

  // Honest readiness trajectory (zero invented points for new users!)
  const readinessPoints = scoreEvents.slice(-8).map((ev, idx) => ({
    label: new Date(ev.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    percent: ev.score,
    track: ev.track,
    title: ev.label,
    index: idx,
  }));

  const destinationBreakdown = (journey?.destinations || []).map((d) => {
    const done = (d.milestones || []).filter((m) => m.status === 'completed').length;
    const total = Math.max(1, (d.milestones || []).length);
    return {
      id: d.id,
      order: d.order,
      title: d.shortLabel,
      status: d.status,
      percent: Math.round((done / total) * 100),
      assessmentStatus: d.assessment?.status || 'not_started',
    };
  });

  const assessmentComparison = {
    knowledge: compareLatest(knowledgeHistory, (x) => x.percent),
    algorithm: compareLatest(dsaHistory, (x) => x.percent),
    development: compareLatest(devAttemptHistory, (x) => x.percent),
    project: compareLatest(projectHistory, (x) => x.percent),
    systemDesign: compareLatest(systemDesignHistory, (x) => x.overallScore),
  };

  const githubEvidence = {
    connectedUsername: profile?.github?.username || '',
    repoCount: repoAnalyses.length,
    detectedLanguages: [...new Set(repoAnalyses.flatMap((r) => r.languages || []))],
    evidenceCount: repoAnalyses.reduce((sum, r) => sum + (r.skillEvidence?.length || 0), 0),
    repositories: repoAnalyses.slice(0, 6).map((r) => ({
      repoFullName: r.repoFullName,
      repoName: r.repoName,
      languages: r.languages || [],
      frameworks: r.frameworks || [],
      evidenceCount: (r.skillEvidence || []).length,
      analyzedAt: r.analyzedAt || r.createdAt,
    })),
  };

  const vaultActivity = {
    documentCount: vaultDocs.length,
    totalChunks: vaultDocs.reduce((sum, v) => sum + (v.chunkCount || 0), 0),
    collections: [...new Set(vaultDocs.map((v) => v.collectionName || 'General'))],
    indexedCount: vaultDocs.filter((v) => v.indexStatus === 'indexed').length,
    lexicalOnlyCount: vaultDocs.filter((v) => v.indexStatus === 'lexical_only').length,
    recentDocuments: [...vaultDocs]
      .sort((a, b) => new Date(b.uploadedAt || b.createdAt) - new Date(a.uploadedAt || a.createdAt))
      .slice(0, 5)
      .map((v) => ({
        id: v._id,
        title: v.title,
        collectionName: v.collectionName,
        chunkCount: v.chunkCount || 0,
        indexStatus: v.indexStatus,
        uploadedAt: v.uploadedAt || v.createdAt,
      })),
  };

  const consistency = computeConsistencyMetrics({
    profile,
    journey,
    attempts,
    projectEvaluations,
    systemDesignAttempts,
    repoAnalyses,
    vaultDocs,
    now,
  });

  // Personalised next actions grounded strictly in current evidence state
  const nextActions = [];
  if (!hasAssessmentHistory) {
    nextActions.push({
      title: 'Run your first evidence check',
      reason: 'Verify where you stand across conceptual, DSA, or practical tasks before optimizing further.',
      actionLabel: 'Open assessments',
      path: '/assess',
      priority: 'high',
    });
  }
  if (recurringMistakes[0]) {
    nextActions.push({
      title: `Resolve "${recurringMistakes[0].label}"`,
      reason: `Seen ${recurringMistakes[0].count}× in recent evaluations. Walk through the misconception interactively.`,
      actionLabel: 'Review with Tutor',
      path: '/tutor',
      priority: 'high',
    });
  }
  if (careerReadiness.missingSkills[0]) {
    nextActions.push({
      title: `Build ${careerReadiness.missingSkills[0].skill} fundamentals`,
      reason: `Missing prerequisite for ${careerReadiness.target.title}.`,
      actionLabel: 'Open Learning Vault',
      path: '/learn',
      priority: 'normal',
    });
  }
  if (githubEvidence.repoCount === 0) {
    nextActions.push({
      title: 'Analyze a GitHub repository',
      reason: 'Connect a repository to anchor questions and evidence in your real code.',
      actionLabel: 'Open profile integrations',
      path: '/profile',
      priority: 'low',
    });
  }
  if (nextActions.length === 0) {
    nextActions.push({
      title: 'Attempt an architecture challenge',
      reason: `Deepen system trade-offs for ${careerReadiness.target.title}.`,
      actionLabel: 'Open System Design',
      path: '/assess',
      priority: 'normal',
    });
  }

  const completedGoalsAndCerts = {
    completedMilestones: summary.completedMilestones,
    totalMilestones: summary.totalMilestones,
    completedDestinations: summary.completedDestinations,
    totalDestinations: summary.totalDestinations,
    completedLearningItems: (journey?.completedLearningItems || []).length,
    completedDestinationAssessments: (journey?.destinations || []).filter((d) => d.assessment?.status === 'completed').length,
    certifications: profile?.certifications || [],
  };

  return {
    userName: profile?.name || '',
    targetCareer: journey?.targetCareer || careerReadiness.target.title,
    hasAssessmentHistory,
    overallPercent: summary.overallPercent,
    overallProficiency: overallCompScore,
    dimensions: skillIntel.dimensions,
    evidenceStateCounts: skillIntel.stateCounts,
    completedDestinations: summary.completedDestinations,
    totalDestinations: summary.totalDestinations,
    completedMilestones: summary.completedMilestones,
    totalMilestones: summary.totalMilestones,
    destinationBreakdown,
    skills: enrichedSkills,
    strengthsAndWeaknesses: { strengths, weaknesses },
    knowledgeHistory,
    dsaHistory,
    developmentHistory: [...devAttemptHistory, ...projectHistory].sort(
      (a, b) => new Date(b.completedAt) - new Date(a.completedAt),
    ),
    systemDesignHistory,
    assessmentImprovements: attempts,
    assessmentComparison,
    githubEvidence,
    vaultActivity,
    careerReadiness: {
      targetTitle: careerReadiness.target.title,
      alreadyKnowsCount: careerReadiness.alreadyKnows.length,
      independentlyBuildsCount: careerReadiness.independentlyBuilds.length,
      weakFundamentalsCount: careerReadiness.weakFundamentals.length,
      missingSkillsCount: careerReadiness.missingSkills.length,
      prioritizedRoadmap: careerReadiness.prioritizedRoadmap.slice(0, 4),
      certifications: careerReadiness.certifications,
    },
    completedGoalsAndCerts,
    recurringMistakes,
    periodSummaries: {
      weekly: computeWindowSummary({ events: activityEvents, scores: scoreEvents, days: 7, now }),
      monthly: computeWindowSummary({ events: activityEvents, scores: scoreEvents, days: 30, now }),
    },
    consistency,
    readinessPoints,
    skillGrowth: journey?.growthHistory || [],
    activityTimeline: activityEvents.slice(0, 14),
    nextActions,
  };
}
