import { OFFICIAL_CERTIFICATIONS } from './skillAndCareerIntelligence.js';

const RESOURCE_CATALOG = {
  javascript: [
    { title: 'MDN JavaScript Guide', kind: 'docs', provider: 'MDN', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide' },
    { title: 'JavaScript.info Modern Tutorial', kind: 'guide', provider: 'javascript.info', url: 'https://javascript.info/' },
    { title: 'JavaScript Concepts (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=javascript+event+loop+closures+async+await+tutorial' },
  ],
  react: [
    { title: 'React Official Learn Guide', kind: 'docs', provider: 'react.dev', url: 'https://react.dev/learn' },
    { title: 'Managing State in React', kind: 'guide', provider: 'react.dev', url: 'https://react.dev/learn/managing-state' },
    { title: 'React Hooks & State (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=react+hooks+state+management+full+tutorial' },
  ],
  'node.js': [
    { title: 'Node.js Official Learn', kind: 'docs', provider: 'nodejs.org', url: 'https://nodejs.org/en/learn' },
    { title: 'Node.js Async Patterns (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=nodejs+architecture+async+tutorial' },
  ],
  express: [
    { title: 'Express.js Routing & Middleware', kind: 'docs', provider: 'expressjs.com', url: 'https://expressjs.com/en/guide/routing.html' },
    { title: 'Express Error Handling', kind: 'guide', provider: 'expressjs.com', url: 'https://expressjs.com/en/guide/error-handling.html' },
    { title: 'Express REST APIs (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=express+js+rest+api+middleware+tutorial' },
  ],
  mongodb: [
    { title: 'MongoDB University Free Courses', kind: 'guide', provider: 'MongoDB', url: 'https://learn.mongodb.com/' },
    { title: 'MongoDB Schema & Indexing Docs', kind: 'docs', provider: 'MongoDB', url: 'https://www.mongodb.com/docs/manual/indexes/' },
    { title: 'MongoDB Indexing & Aggregation (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=mongodb+schema+design+indexing+tutorial' },
  ],
  sql: [
    { title: 'SQLBolt Interactive Lessons', kind: 'guide', provider: 'SQLBolt', url: 'https://sqlbolt.com/' },
    { title: 'PostgreSQL Documentation', kind: 'docs', provider: 'PostgreSQL', url: 'https://www.postgresql.org/docs/current/tutorial.html' },
    { title: 'SQL Joins & Indexing (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=sql+joins+indexing+query+optimization+tutorial' },
  ],
  python: [
    { title: 'Official Python Tutorial', kind: 'docs', provider: 'python.org', url: 'https://docs.python.org/3/tutorial/' },
    { title: 'Real Python Guides', kind: 'guide', provider: 'Real Python', url: 'https://realpython.com/' },
    { title: 'Python Deep Dive (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=python+programming+full+course+tutorial' },
  ],
  authentication: [
    { title: 'OWASP Authentication Cheat Sheet', kind: 'docs', provider: 'OWASP', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html' },
    { title: 'JWT Introduction', kind: 'guide', provider: 'jwt.io', url: 'https://jwt.io/introduction' },
    { title: 'Auth & Security Best Practices (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=web+authentication+jwt+oauth+security+explained' },
  ],
  'rest apis': [
    { title: 'MDN HTTP Overview & Status Codes', kind: 'docs', provider: 'MDN', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status' },
    { title: 'RESTful API Design Best Practices', kind: 'guide', provider: 'roadmap.sh', url: 'https://roadmap.sh/api-design' },
    { title: 'REST API Design (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=rest+api+design+best+practices+tutorial' },
  ],
  docker: [
    { title: 'Docker Official Get Started', kind: 'docs', provider: 'Docker', url: 'https://docs.docker.com/get-started/' },
    { title: 'Docker Tutorial (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=docker+full+tutorial+containers' },
  ],
  'system architecture': [
    { title: 'System Design Primer (GitHub)', kind: 'guide', provider: 'GitHub', url: 'https://github.com/donnemartin/system-design-primer' },
    { title: 'System Design Roadmap', kind: 'docs', provider: 'roadmap.sh', url: 'https://roadmap.sh/system-design' },
    { title: 'System Design Fundamentals (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=system+design+fundamentals+caching+queues+scaling' },
  ],
  'caching / queues': [
    { title: 'Redis Documentation', kind: 'docs', provider: 'Redis', url: 'https://redis.io/docs/latest/' },
    { title: 'Redis & Caching Patterns (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=redis+caching+patterns+message+queues+tutorial' },
  ],
  dsa: [
    { title: 'NeetCode Roadmap', kind: 'guide', provider: 'neetcode.io', url: 'https://neetcode.io/roadmap' },
    { title: 'Visualgo Interactive Algorithms', kind: 'docs', provider: 'VisuAlgo', url: 'https://visualgo.net/en' },
    { title: 'Data Structures & Algorithms (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=data+structures+and+algorithms+explained' },
  ],
  pytorch: [
    { title: 'PyTorch Official Tutorials', kind: 'docs', provider: 'pytorch.org', url: 'https://pytorch.org/tutorials/' },
    { title: 'PyTorch Course (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=pytorch+full+tutorial+deep+learning' },
  ],
  typescript: [
    { title: 'TypeScript Handbook', kind: 'docs', provider: 'typescriptlang.org', url: 'https://www.typescriptlang.org/docs/handbook/intro.html' },
    { title: 'TypeScript Tutorial (Video Search)', kind: 'video', provider: 'YouTube', url: 'https://www.youtube.com/results?search_query=typescript+handbook+full+tutorial' },
  ],
};

function matchTopicKey(text = '') {
  const lower = String(text || '').toLowerCase();
  const keys = Object.keys(RESOURCE_CATALOG);
  for (const k of keys) {
    if (lower.includes(k)) return k;
  }
  if (/algorithm|leetcode|sliding window|graph|dp|binary search/.test(lower)) return 'dsa';
  if (/redis|queue|bullmq|kafka|cache/.test(lower)) return 'caching / queues';
  if (/auth|jwt|oauth|login|password|security|idor/.test(lower)) return 'authentication';
  if (/api|endpoint|http|rest/.test(lower)) return 'rest apis';
  if (/system design|architect|scal|load balanc/.test(lower)) return 'system architecture';
  if (/error|async|promise|closure|js\b/.test(lower)) return 'javascript';
  if (/hook|state|jsx|component/.test(lower)) return 'react';
  if (/schema|index|mongo|mongoose/.test(lower)) return 'mongodb';
  return null;
}

export function getResourcesForText(queryText = '', fallbackTopics = [], limit = 6) {
  const found = [];
  const seenUrls = new Set();

  const push = (item) => {
    if (!item?.url || seenUrls.has(item.url) || found.length >= limit) return;
    seenUrls.add(item.url);
    found.push(item);
  };

  const primaryKey = matchTopicKey(queryText);
  if (primaryKey) RESOURCE_CATALOG[primaryKey].forEach(push);

  for (const t of fallbackTopics) {
    const key = matchTopicKey(t);
    if (key) RESOURCE_CATALOG[key].slice(0, 2).forEach(push);
  }

  // Always offer an honest dynamic video & docs search for the exact concept
  const cleanTopic = String(queryText || fallbackTopics[0] || 'software engineering')
    .replace(/[^a-zA-Z0-9 +.#-]/g, ' ')
    .trim()
    .slice(0, 60);
  if (cleanTopic && found.length < limit) {
    push({
      title: `"${cleanTopic}" Explained (Video Results)`,
      kind: 'video',
      provider: 'YouTube',
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${cleanTopic} tutorial`)}`,
    });
    push({
      title: `MDN Search: ${cleanTopic}`,
      kind: 'docs',
      provider: 'MDN',
      url: `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(cleanTopic)}`,
    });
  }
  return found.slice(0, limit);
}

/**
 * Compares every skill/technology the user PUT/CLAIMED (profile, resume, LinkedIn, GitHub)
 * against what was ACTUALLY PROVEN in completed assessments, projects, and system design checks.
 */
export function buildClaimedVsProvenMatrix({
  profile = {},
  repoAnalyses = [],
  attempts = [],
  projectEvaluations = [],
  systemDesignAttempts = [],
}) {
  const map = new Map();

  const ensure = (rawName) => {
    const name = String(rawName || '').trim();
    if (!name) return null;
    const key = name.toLowerCase();
    if (!map.has(key)) {
      map.set(key, {
        skill: name,
        claimedLevel: '',
        claimedSources: [],
        testedCount: 0,
        passedCount: 0,
        scores: [],
        lastTestTitle: '',
        provenScore: null,
        provenState: 'untested', // 'verified' | 'partial' | 'failed' | 'untested'
        gapNote: '',
        actionPath: '/assess',
      });
    }
    return map.get(key);
  };

  const addSource = (entry, label) => {
    if (entry && label && !entry.claimedSources.includes(label)) {
      entry.claimedSources.push(label);
    }
  };

  // 1. Self-declared profile / onboarding / resume skills
  for (const s of profile?.skills || []) {
    const e = ensure(s.name);
    if (!e) continue;
    e.claimedLevel = s.proficiency || 'working';
    addSource(e, 'Profile');
  }

  // 2. LinkedIn claimed skills
  for (const sk of profile?.platformConnections?.linkedin?.claimedSkills || []) {
    const e = ensure(sk);
    if (!e) continue;
    if (!e.claimedLevel) e.claimedLevel = 'claimed';
    addSource(e, 'LinkedIn');
  }

  // 3. GitHub detected languages & deep repo analysis frameworks/concepts
  for (const lang of profile?.github?.detectedLanguages || []) {
    const e = ensure(lang);
    if (!e) continue;
    if (!e.claimedLevel) e.claimedLevel = 'detected';
    addSource(e, 'GitHub');
  }
  for (const repo of repoAnalyses) {
    for (const fw of repo.frameworks || []) {
      const e = ensure(fw);
      if (!e) continue;
      if (!e.claimedLevel) e.claimedLevel = 'in repo';
      addSource(e, `Repo: ${repo.repoName}`);
    }
    for (const se of repo.skillEvidence || []) {
      const e = ensure(se.skill);
      if (!e) continue;
      if (!e.claimedLevel) e.claimedLevel = se.evidenceState === 'implemented' ? 'implemented' : 'in repo';
      addSource(e, `Repo: ${repo.repoName}`);
    }
  }

  // 4. Actual test evidence from AssessmentAttempts (Knowledge / Big Test / DSA / Dev)
  for (const att of attempts) {
    for (const r of att.results || []) {
      if (!r.skill) continue;
      const e = ensure(r.skill);
      if (!e) continue;
      e.testedCount += 1;
      if (r.correct) e.passedCount += 1;
      e.scores.push(r.correct ? 100 : 0);
      e.lastTestTitle = att.title;
    }
    if (att.track === 'algorithm') {
      const e = ensure('DSA / Algorithms');
      if (e) {
        e.testedCount += 1;
        e.scores.push(att.percent);
        if (att.percent >= 70) e.passedCount += 1;
        e.lastTestTitle = att.title;
      }
    }
    if (att.track === 'development') {
      const e = ensure('Practical Implementation');
      if (e) {
        e.testedCount += 1;
        e.scores.push(att.percent);
        if (att.percent >= 70) e.passedCount += 1;
        e.lastTestTitle = att.title;
      }
    }
  }

  // 5. Project Evaluations & System Design
  for (const pe of projectEvaluations) {
    const e = ensure('Practical Implementation');
    if (e) {
      e.testedCount += 1;
      e.scores.push(pe.overallScore);
      if (pe.overallScore >= 70) e.passedCount += 1;
      e.lastTestTitle = pe.title;
    }
  }
  for (const sd of systemDesignAttempts) {
    const e = ensure('System Architecture');
    if (e) {
      e.testedCount += 1;
      e.scores.push(sd.overallScore);
      if (sd.overallScore >= 70) e.passedCount += 1;
      e.lastTestTitle = sd.title;
    }
  }

  const rows = Array.from(map.values()).map((e) => {
    if (e.scores.length > 0) {
      e.provenScore = Math.round(e.scores.reduce((a, b) => a + b, 0) / e.scores.length);
      if (e.provenScore >= 70) {
        e.provenState = 'verified';
        e.gapNote = `Proven across ${e.testedCount} check(s) — latest: ${e.lastTestTitle}.`;
        e.actionPath = '/assess';
      } else if (e.provenScore >= 40) {
        e.provenState = 'partial';
        e.gapNote = `Claimed as "${e.claimedLevel || 'known'}", tested at ${e.provenScore}% — reinforce before moving up.`;
        e.actionPath = '/learn';
      } else {
        e.provenState = 'failed';
        e.gapNote = `Claimed vs tested gap: scored ${e.provenScore}% in "${e.lastTestTitle}". Study & re-test.`;
        e.actionPath = '/tutor';
      }
    } else {
      e.provenState = 'untested';
      e.gapNote = e.claimedSources.length > 0
        ? `Listed via ${e.claimedSources.slice(0, 2).join(', ')} — not tested yet.`
        : 'Not tested yet.';
      e.actionPath = '/assess';
    }
    delete e.scores;
    return e;
  });

  const order = { failed: 0, partial: 1, untested: 2, verified: 3 };
  rows.sort((a, b) => (order[a.provenState] ?? 4) - (order[b.provenState] ?? 4));

  return {
    rows,
    counts: {
      claimedTotal: rows.filter((r) => r.claimedSources.length > 0).length,
      verifiedCount: rows.filter((r) => r.provenState === 'verified').length,
      partialCount: rows.filter((r) => r.provenState === 'partial').length,
      failedCount: rows.filter((r) => r.provenState === 'failed').length,
      untestedCount: rows.filter((r) => r.provenState === 'untested').length,
    },
  };
}

export function matchRecommendedCerts(targetTopics = [], targetRole = '', savedCerts = []) {
  const savedSet = new Set((savedCerts || []).map((c) => c.title.toLowerCase()));
  const lowerTopics = targetTopics.map((t) => String(t).toLowerCase());

  return OFFICIAL_CERTIFICATIONS
    .map((c) => {
      const hits = (c.focusSkills || []).filter((f) =>
        lowerTopics.some((t) => t.includes(f.toLowerCase()) || f.toLowerCase().includes(t)),
      );
      const roleHit = targetRole && c.relevantTargets.some((rt) =>
        targetRole.toLowerCase().includes(rt.replace('_', ' ').split(' ')[0]),
      ) ? 1 : 0;
      return { ...c, completed: savedSet.has(c.title.toLowerCase()), score: hits.length * 2 + roleHit };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
}
