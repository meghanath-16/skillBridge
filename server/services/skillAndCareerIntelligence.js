/**
 * Prompt 6 — 5-State Skill Intelligence & Prerequisite Relationship Graph
 * Prompt 7 — 7-Career Readiness, Prioritised Roadmap & Official Certification Intelligence
 */

export const EVIDENCE_STATES = [
  'detected',
  'implemented',
  'comprehension_verified',
  'assessment_verified',
  'independently_demonstrated',
];

export const PREREQUISITE_CHAINS = [
  {
    id: 'js_async',
    domain: 'JavaScript & Concurrency',
    nodes: [
      { id: 'js', label: 'JavaScript', x: 75, y: 70 },
      { id: 'async', label: 'Async Programming', x: 255, y: 70 },
      { id: 'promises', label: 'Promises', x: 445, y: 70 },
      { id: 'async_await', label: 'Async / Await', x: 635, y: 70 },
    ],
    edges: [
      ['js', 'async'],
      ['async', 'promises'],
      ['promises', 'async_await'],
    ],
  },
  {
    id: 'react_state',
    domain: 'Frontend Architecture',
    nodes: [
      { id: 'react', label: 'React', x: 75, y: 155 },
      { id: 'state', label: 'State Management', x: 255, y: 155 },
      { id: 'context', label: 'Context API', x: 445, y: 155 },
      { id: 'adv_state', label: 'Advanced State Arch.', x: 635, y: 155 },
    ],
    edges: [
      ['react', 'state'],
      ['state', 'context'],
      ['context', 'adv_state'],
    ],
  },
  {
    id: 'backend_auth',
    domain: 'Backend & Security',
    nodes: [
      { id: 'backend', label: 'Backend Dev.', x: 75, y: 240 },
      { id: 'rest', label: 'REST APIs', x: 255, y: 240 },
      { id: 'authn', label: 'Authentication', x: 445, y: 240 },
      { id: 'authz', label: 'Authorization', x: 635, y: 240 },
    ],
    edges: [
      ['backend', 'rest'],
      ['rest', 'authn'],
      ['authn', 'authz'],
    ],
  },
  {
    id: 'db_perf',
    domain: 'Databases & Performance',
    nodes: [
      { id: 'db', label: 'Databases', x: 75, y: 325 },
      { id: 'indexing', label: 'Indexing', x: 255, y: 325 },
      { id: 'query_opt', label: 'Query Optimisation', x: 445, y: 325 },
      { id: 'caching', label: 'Caching', x: 635, y: 325 },
    ],
    edges: [
      ['db', 'indexing'],
      ['indexing', 'query_opt'],
      ['query_opt', 'caching'],
    ],
  },
];

const PROF_BASE = { familiar: 28, working: 52, proficient: 76, advanced: 92 };
const STATE_RANK = {
  detected: 1,
  implemented: 2,
  comprehension_verified: 3,
  assessment_verified: 4,
  independently_demonstrated: 5,
};

function mapOldTier(tier) {
  if (tier === 'verified') return 'independently_demonstrated';
  if (tier === 'demonstrated') return 'assessment_verified';
  return 'detected';
}

export function buildDetailedSkillIntelligence({
  profile,
  repoAnalyses = [],
  attempts = [],
  competencyProfile = null,
  journey = null,
}) {
  const skillMap = new Map();

  const ensureSkill = (rawName) => {
    const name = String(rawName || '').trim();
    if (!name) return null;
    const key = name.toLowerCase();
    if (!skillMap.has(key)) {
      skillMap.set(key, {
        name,
        evidenceState: 'detected',
        proficiency: 0,
        confidence: 'low',
        sources: [],
        assessmentPerformance: null,
        weaknesses: [],
        improvementDelta: 0,
        recommendedAction: {
          label: 'Take a Knowledge Check',
          path: '/assess',
        },
      });
    }
    return skillMap.get(key);
  };

  const promote = (entry, nextState) => {
    if (!entry) return;
    if ((STATE_RANK[nextState] || 1) > (STATE_RANK[entry.evidenceState] || 1)) {
      entry.evidenceState = nextState;
    }
  };

  // 1. Onboarding / Profile declared skills
  for (const s of profile?.skills || []) {
    const e = ensureSkill(s.name);
    if (!e) continue;
    e.proficiency = Math.max(e.proficiency, PROF_BASE[s.proficiency] || 40);
    if (!e.sources.includes('Declared in profile')) e.sources.push('Declared in profile');
  }

  // 2. EvidenceSkills from prior evaluations
  for (const ev of profile?.evidenceSkills || []) {
    const e = ensureSkill(ev.name);
    if (!e) continue;
    promote(e, mapOldTier(ev.tier));
    (ev.sources || []).forEach((src) => {
      if (!e.sources.includes(src)) e.sources.push(src);
    });
    if (ev.lastScore !== null && ev.lastScore !== undefined) {
      e.assessmentPerformance = ev.lastScore;
      e.proficiency = Math.round(e.proficiency * 0.4 + ev.lastScore * 0.6);
    }
  }

  // 3. Repository implementation evidence
  for (const repo of repoAnalyses) {
    for (const se of repo.skillEvidence || []) {
      const e = ensureSkill(se.skill);
      if (!e) continue;
      if (se.evidenceState === 'implemented') promote(e, 'implemented');
      const refLabel = `Repo: ${repo.repoName}${se.references?.[0]?.filePath ? ` (${se.references[0].filePath})` : ''}`;
      if (!e.sources.includes(refLabel)) e.sources.push(refLabel);
      if (e.proficiency < 45 && se.evidenceState === 'implemented') {
        e.proficiency = se.complexity === 'complex' ? 68 : se.complexity === 'moderate' ? 56 : 45;
      }
    }
  }

  // 4. Assessment attempts (update performance & weaknesses directly)
  for (const att of attempts) {
    for (const r of att.results || []) {
      if (!r.skill) continue;
      const e = ensureSkill(r.skill);
      if (!e) continue;
      if (r.correct) {
        promote(e, r.type === 'code_comprehension' ? 'comprehension_verified' : 'assessment_verified');
        e.assessmentPerformance = e.assessmentPerformance === null ? 100 : Math.round((e.assessmentPerformance + 100) / 2);
      } else {
        e.weaknesses.push(`Missed ${r.type.replace('_', ' ')} check in "${att.title}"`);
        e.assessmentPerformance = e.assessmentPerformance === null ? 25 : Math.round(e.assessmentPerformance * 0.6);
      }
    }
    if (att.track === 'development' && att.percent >= 80) {
      const impl = ensureSkill('Practical Implementation');
      if (impl) {
        promote(impl, 'independently_demonstrated');
        impl.proficiency = Math.max(impl.proficiency, att.percent);
      }
    }
  }

  // 5. Growth deltas from journey history
  for (const g of journey?.growthHistory || []) {
    if (g.fromLevel === 'Baseline') continue;
    const e = skillMap.get((g.skillName || '').toLowerCase());
    if (e) e.improvementDelta += 12;
  }

  // Compute confidence & recommended next action per skill
  const skills = Array.from(skillMap.values()).map((e) => {
    const rank = STATE_RANK[e.evidenceState] || 1;
    const confidence =
      rank >= 4 && e.sources.length >= 2
        ? 'high'
        : rank >= 2 || e.sources.length >= 2
          ? 'moderate'
          : 'low';

    let recommendedAction = { label: 'Verify with Knowledge Check', path: '/assess' };
    if (e.evidenceState === 'detected') {
      recommendedAction = { label: 'Build or inspect repo usage', path: '/learn' };
    } else if (e.evidenceState === 'implemented') {
      recommendedAction = { label: 'Explain it with Repo Coach', path: '/tutor' };
    } else if (e.evidenceState === 'comprehension_verified' || e.evidenceState === 'assessment_verified') {
      recommendedAction = { label: 'Prove in Dev Workbench', path: '/assess' };
    } else {
      recommendedAction = { label: 'Deepen architecture trade-offs', path: '/careers' };
    }

    return {
      ...e,
      weaknesses: [...new Set(e.weaknesses)].slice(0, 3),
      confidence,
      recommendedAction,
    };
  }).sort((a, b) => (STATE_RANK[b.evidenceState] || 0) - (STATE_RANK[a.evidenceState] || 0));

  const comps = competencyProfile?.competencies || {};
  const dimensions = {
    knowledge: comps.conceptual?.score ?? null,
    problemSolving: comps.dsa?.score ?? null,
    practicalImplementation: comps.implementation?.score ?? null,
    debugging: comps.debugging?.score ?? null,
    architecture: comps.architecture?.score ?? null,
  };

  return {
    skills,
    stateCounts: EVIDENCE_STATES.reduce((acc, st) => {
      acc[st] = skills.filter((s) => s.evidenceState === st).length;
      return acc;
    }, {}),
    dimensions,
    prerequisiteChains: PREREQUISITE_CHAINS,
  };
}

// ---------- PROMPT 7: 7 TARGET CAREERS & CERTIFICATION INTELLIGENCE ----------

export const SEVEN_CAREER_TARGETS = [
  {
    id: 'fullstack_developer',
    title: 'Full-Stack Developer',
    summary: 'Design, build, test, and ship complete web applications across UI, APIs, and persistent storage.',
    coreCompetencies: [
      { skill: 'JavaScript', priority: 'Core foundation', prereq: null },
      { skill: 'React', priority: 'High leverage', prereq: 'JavaScript' },
      { skill: 'REST APIs', priority: 'Core foundation', prereq: 'JavaScript' },
      { skill: 'MongoDB', priority: 'High leverage', prereq: 'REST APIs' },
      { skill: 'Authentication', priority: 'High leverage', prereq: 'REST APIs' },
      { skill: 'Testing', priority: 'Production rigor', prereq: 'React' },
    ],
    recommendedProjects: [
      { title: 'Authenticated Task & Audit API', targets: ['Authentication', 'REST APIs', 'MongoDB'], desc: 'Build a role-aware Express API with input validation, pagination, and integration tests.' },
      { title: 'Accessible Multi-Step React Studio', targets: ['React', 'JavaScript', 'Testing'], desc: 'Draft-persisting form architecture with keyboard traversal and honest loading/error states.' },
    ],
  },
  {
    id: 'backend_engineer',
    title: 'Backend Engineer',
    summary: 'Own resilient server architectures, data integrity, security boundaries, caching, and reliable APIs.',
    coreCompetencies: [
      { skill: 'Node.js', priority: 'Core foundation', prereq: null },
      { skill: 'REST APIs', priority: 'Core foundation', prereq: 'Node.js' },
      { skill: 'SQL', priority: 'Core foundation', prereq: null },
      { skill: 'Authentication', priority: 'High leverage', prereq: 'REST APIs' },
      { skill: 'Caching / Queues', priority: 'Production rigor', prereq: 'SQL' },
      { skill: 'System Architecture', priority: 'High leverage', prereq: 'REST APIs' },
    ],
    recommendedProjects: [
      { title: 'Rate-Limited API with Redis Caching', targets: ['Caching / Queues', 'REST APIs'], desc: 'Implement cache-aside reads with explicit invalidation and fallback when cache goes offline.' },
      { title: 'Relational Schema & Migration Lab', targets: ['SQL', 'System Architecture'], desc: 'Design indexed tables, prevent fan-out joins, and document query plans.' },
    ],
  },
  {
    id: 'ai_engineer',
    title: 'AI Engineer',
    summary: 'Integrate foundation models safely into software products with retrieval, evaluation harnesses, and low-latency APIs.',
    coreCompetencies: [
      { skill: 'Python', priority: 'Core foundation', prereq: null },
      { skill: 'REST APIs', priority: 'Core foundation', prereq: 'Python' },
      { skill: 'Evaluation Design', priority: 'High leverage', prereq: 'Python' },
      { skill: 'SQL', priority: 'Supporting', prereq: null },
      { skill: 'Docker', priority: 'Production rigor', prereq: 'REST APIs' },
      { skill: 'Caching / Queues', priority: 'Production rigor', prereq: 'REST APIs' },
    ],
    recommendedProjects: [
      { title: 'Grounded RAG Document Assistant', targets: ['Evaluation Design', 'Python'], desc: 'Chunk PDFs, store vector embeddings, cite exact page numbers, and evaluate faithfulness.' },
      { title: 'Containerized Inference API', targets: ['Docker', 'REST APIs'], desc: 'Wrap async model calls with strict timeouts, retries, and structured error envelopes.' },
    ],
  },
  {
    id: 'ml_engineer',
    title: 'Machine Learning Engineer',
    summary: 'Train, evaluate, optimize, and deploy statistical and deep learning systems cleanly in production.',
    coreCompetencies: [
      { skill: 'Python', priority: 'Core foundation', prereq: null },
      { skill: 'Machine Learning', priority: 'Core foundation', prereq: 'Python' },
      { skill: 'PyTorch', priority: 'High leverage', prereq: 'Machine Learning' },
      { skill: 'SQL', priority: 'Core foundation', prereq: null },
      { skill: 'Evaluation Design', priority: 'High leverage', prereq: 'Machine Learning' },
      { skill: 'Docker', priority: 'Production rigor', prereq: 'Python' },
    ],
    recommendedProjects: [
      { title: 'Reproducible Experiment Tracking Pipeline', targets: ['Machine Learning', 'Evaluation Design'], desc: 'Benchmark baseline vs tuned models with explicit validation splits and error analysis.' },
    ],
  },
  {
    id: 'data_engineer',
    title: 'Data Engineer',
    summary: 'Architect clean ingestion pipelines, dependable schemas, and automated data quality contracts.',
    coreCompetencies: [
      { skill: 'SQL', priority: 'Core foundation', prereq: null },
      { skill: 'Python', priority: 'Core foundation', prereq: null },
      { skill: 'Data Modeling', priority: 'High leverage', prereq: 'SQL' },
      { skill: 'Caching / Queues', priority: 'Supporting', prereq: 'Python' },
      { skill: 'Docker', priority: 'Production rigor', prereq: 'Python' },
      { skill: 'Testing', priority: 'Production rigor', prereq: 'SQL' },
    ],
    recommendedProjects: [
      { title: 'Validated Batch ETL with Data Contracts', targets: ['Data Modeling', 'SQL', 'Testing'], desc: 'Ingest event JSON, assert null/freshness invariants, and publish analytical tables.' },
    ],
  },
  {
    id: 'cloud_engineer',
    title: 'Cloud Engineer',
    summary: 'Provision reproducible infrastructure, CI/CD automation, container orchestration, security IAM, and observability.',
    coreCompetencies: [
      { skill: 'Docker', priority: 'Core foundation', prereq: null },
      { skill: 'AWS / Cloud', priority: 'Core foundation', prereq: 'Docker' },
      { skill: 'Git', priority: 'Core foundation', prereq: null },
      { skill: 'System Architecture', priority: 'High leverage', prereq: 'AWS / Cloud' },
      { skill: 'Authentication', priority: 'High leverage', prereq: 'AWS / Cloud' },
      { skill: 'Testing', priority: 'Production rigor', prereq: 'Git' },
    ],
    recommendedProjects: [
      { title: 'Containerized Multi-Service Deploy Stack', targets: ['Docker', 'AWS / Cloud'], desc: 'Ship API + database + health checks with least-privilege env configuration and zero-downtime rollouts.' },
    ],
  },
  {
    id: 'software_development_engineer',
    title: 'Software Development Engineer',
    summary: 'Build reliable software across problem-solving, core data structures, clean architecture, and collaborative delivery.',
    coreCompetencies: [
      { skill: 'Data Structures', priority: 'Core foundation', prereq: null },
      { skill: 'JavaScript', priority: 'Core foundation', prereq: null },
      { skill: 'Git', priority: 'Core foundation', prereq: null },
      { skill: 'System Architecture', priority: 'High leverage', prereq: 'Data Structures' },
      { skill: 'Testing', priority: 'Production rigor', prereq: 'JavaScript' },
      { skill: 'SQL', priority: 'Supporting', prereq: null },
    ],
    recommendedProjects: [
      { title: 'High-Throughput In-Memory Indexer', targets: ['Data Structures', 'Testing'], desc: 'Benchmark O(n) vs O(n log n) structures with edge-case unit tests and clean APIs.' },
    ],
  },
];

export const OFFICIAL_CERTIFICATIONS = [
  {
    id: 'aws_ccp',
    title: 'AWS Certified Cloud Practitioner',
    provider: 'Amazon Web Services',
    officialUrl: 'https://aws.amazon.com/certification/certified-cloud-practitioner/',
    difficulty: 'Foundational',
    eligibility: 'No formal prerequisites; basic familiarity with IT services recommended.',
    relevantTargets: ['cloud_engineer', 'backend_engineer', 'fullstack_developer', 'software_development_engineer'],
    focusSkills: ['AWS / Cloud', 'Security', 'Architecture'],
  },
  {
    id: 'mongodb_dev',
    title: 'MongoDB Associate Developer',
    provider: 'MongoDB University',
    officialUrl: 'https://learn.mongodb.com/pages/certification-program',
    difficulty: 'Associate',
    eligibility: 'Recommended hands-on experience building applications with MongoDB CRUD, indexing, and aggregation.',
    relevantTargets: ['fullstack_developer', 'backend_engineer', 'software_development_engineer'],
    focusSkills: ['MongoDB', 'Data Modeling', 'REST APIs'],
  },
  {
    id: 'meta_backend',
    title: 'Meta Back-End Developer Professional Certificate',
    provider: 'Meta (via Coursera)',
    officialUrl: 'https://www.coursera.org/professional-certificates/meta-back-end-developer',
    difficulty: 'Foundational',
    eligibility: 'Open enrollment; no prior professional experience required.',
    relevantTargets: ['backend_engineer', 'fullstack_developer'],
    focusSkills: ['REST APIs', 'SQL', 'Authentication'],
  },
  {
    id: 'azure_ai',
    title: 'Microsoft Certified: Azure AI Engineer Associate',
    provider: 'Microsoft Learn',
    officialUrl: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-engineer/',
    difficulty: 'Intermediate',
    eligibility: 'Familiarity with Python or C# and building REST-based applications recommended.',
    relevantTargets: ['ai_engineer', 'ml_engineer'],
    focusSkills: ['Machine Learning', 'Python', 'Evaluation Design'],
  },
  {
    id: 'gcp_pde',
    title: 'Google Cloud Professional Data Engineer',
    provider: 'Google Cloud',
    officialUrl: 'https://cloud.google.com/learn/certification/data-engineer',
    difficulty: 'Professional',
    eligibility: 'Official guide recommends 3+ years industry experience including 1+ year designing data solutions.',
    relevantTargets: ['data_engineer', 'ml_engineer'],
    focusSkills: ['SQL', 'Data Modeling', 'System Architecture'],
  },
  {
    id: 'aws_dva',
    title: 'AWS Certified Developer — Associate',
    provider: 'Amazon Web Services',
    officialUrl: 'https://aws.amazon.com/certification/certified-developer-associate/',
    difficulty: 'Intermediate',
    eligibility: 'Hands-on experience developing and maintaining cloud-backed applications recommended.',
    relevantTargets: ['cloud_engineer', 'backend_engineer', 'fullstack_developer'],
    focusSkills: ['Docker', 'AWS / Cloud', 'REST APIs'],
  },
];

export function buildCareerReadinessReport({ targetId, skillIntelligence, profile }) {
  const target =
    SEVEN_CAREER_TARGETS.find((t) => t.id === targetId) ||
    SEVEN_CAREER_TARGETS.find(
      (t) => t.title.toLowerCase() === (profile?.idealFuture?.targetRoles?.[0] || '').toLowerCase(),
    ) ||
    SEVEN_CAREER_TARGETS[0];

  const byName = new Map(
    (skillIntelligence.skills || []).map((s) => [s.name.toLowerCase(), s]),
  );

  const alreadyKnows = [];
  const independentlyBuilds = [];
  const weakFundamentals = [];
  const missingSkills = [];

  for (const req of target.coreCompetencies) {
    const found = byName.get(req.skill.toLowerCase());
    if (!found) {
      missingSkills.push({ ...req, reason: 'No profile, repository, or assessment evidence yet.' });
    } else if (found.evidenceState === 'independently_demonstrated') {
      independentlyBuilds.push({ ...req, skillData: found });
      alreadyKnows.push({ ...req, skillData: found });
    } else if (found.evidenceState === 'assessment_verified' || found.evidenceState === 'comprehension_verified') {
      alreadyKnows.push({ ...req, skillData: found });
    } else {
      weakFundamentals.push({ ...req, skillData: found });
    }
  }

  // Prerequisite-ordered roadmap (items with no prereq first)
  const needsWork = [...missingSkills, ...weakFundamentals];
  const prioritizedRoadmap = [
    ...needsWork.filter((x) => !x.prereq),
    ...needsWork.filter((x) => Boolean(x.prereq)),
  ].map((item, idx) => ({
    order: idx + 1,
    skill: item.skill,
    priority: item.priority,
    prereq: item.prereq,
    action: item.skillData
      ? `Verify ${item.skill} beyond ${item.skillData.evidenceState.replace('_', ' ')}`
      : `Build foundational fluency in ${item.skill}`,
  }));

  const completedCertTitles = new Set(
    (profile?.certifications || []).map((c) => c.title.toLowerCase()),
  );

  const certifications = OFFICIAL_CERTIFICATIONS
    .filter((c) => c.relevantTargets.includes(target.id))
    .map((c) => ({
      ...c,
      completed: completedCertTitles.has(c.title.toLowerCase()),
    }));

  const recommendedProjects = target.recommendedProjects.filter((p) =>
    p.targets.some((t) => needsWork.some((nw) => nw.skill.toLowerCase() === t.toLowerCase())),
  );

  return {
    target,
    allTargets: SEVEN_CAREER_TARGETS.map((t) => ({ id: t.id, title: t.title, summary: t.summary })),
    alreadyKnows,
    independentlyBuilds,
    weakFundamentals,
    missingSkills,
    prioritizedRoadmap,
    recommendedProjects: recommendedProjects.length > 0 ? recommendedProjects : target.recommendedProjects,
    certifications,
    disclaimer:
      'SkillBridge maps evidence against transparent role competencies. It makes no unsupported placement, salary, or hiring guarantees.',
  };
}
