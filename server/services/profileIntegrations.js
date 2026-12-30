/**
 * Official-access-only professional profile adapters (zero unauthorized scraping).
 * Clearly reports API restrictions when platforms do not expose public read APIs.
 */

export async function fetchHackerRankProfile(rawUsername) {
  const username = String(rawUsername || '')
    .trim()
    .replace(/^@/, '')
    .replace(/^https?:\/\/(www\.)?hackerrank\.com\/(profile\/)?/i, '')
    .split('/')[0];

  if (!/^[a-zA-Z0-9._-]{1,40}$/.test(username)) {
    throw new Error('Please enter a valid HackerRank username.');
  }

  try {
    const badgesRes = await fetch(
      `https://www.hackerrank.com/rest/hackers/${encodeURIComponent(username)}/badges`,
      { headers: { 'User-Agent': 'SkillBridge-Atlas-Evaluator' } },
    );

    if (!badgesRes.ok) {
      return {
        status: 'restricted',
        username,
        badges: [],
        verifiedSkills: [],
        note: `HackerRank public endpoint returned HTTP ${badgesRes.status}. You can supplement verified badges manually below without scraping.`,
        lastSyncedAt: new Date(),
      };
    }

    const json = await badgesRes.json();
    const models = Array.isArray(json?.models) ? json.models : [];
    const badges = models
      .filter((b) => (b.stars || 0) > 0)
      .map((b) => ({ name: b.badge_name || b.name, stars: b.stars || 0 }))
      .slice(0, 10);

    return {
      status: badges.length > 0 ? 'connected' : 'manual',
      username,
      badges,
      verifiedSkills: badges.map((b) => b.name),
      note: badges.length
        ? `Synced ${badges.length} public HackerRank badges.`
        : 'Profile reached; no public starred badges exposed yet.',
      lastSyncedAt: new Date(),
    };
  } catch (err) {
    return {
      status: 'error',
      username,
      badges: [],
      verifiedSkills: [],
      note: `Could not reach HackerRank public API (${err.message}). Add badges manually instead.`,
      lastSyncedAt: null,
    };
  }
}

export async function fetchKaggleProfile(rawUsername) {
  const username = String(rawUsername || '')
    .trim()
    .replace(/^@/, '')
    .replace(/^https?:\/\/(www\.)?kaggle\.com\//i, '')
    .split('/')[0];

  if (!/^[a-zA-Z0-9_-]{1,40}$/.test(username)) {
    throw new Error('Please enter a valid Kaggle username.');
  }

  const kaggleUser = (process.env.KAGGLE_USERNAME || '').trim();
  const kaggleKey = (process.env.KAGGLE_KEY || '').trim();

  if (!kaggleUser || !kaggleKey) {
    return {
      status: 'restricted',
      username,
      datasetsCount: null,
      notebooksCount: null,
      competitionsCount: null,
      highlightedWork: [],
      note: 'Kaggle requires official API credentials (KAGGLE_USERNAME & KAGGLE_KEY in server/.env) for structured dataset/notebook listing. Add notebooks manually below without unauthorized scraping.',
      lastSyncedAt: new Date(),
    };
  }

  try {
    const auth = Buffer.from(`${kaggleUser}:${kaggleKey}`).toString('base64');
    const headers = { Authorization: `Basic ${auth}` };
    const [dsRes, knRes] = await Promise.all([
      fetch(`https://www.kaggle.com/api/v1/datasets/list?user=${encodeURIComponent(username)}`, { headers }),
      fetch(`https://www.kaggle.com/api/v1/kernels/list?user=${encodeURIComponent(username)}`, { headers }),
    ]);

    if (!dsRes.ok && !knRes.ok) {
      throw new Error(`Kaggle API status ${dsRes.status}/${knRes.status}`);
    }
    const datasets = dsRes.ok ? await dsRes.json() : [];
    const kernels = knRes.ok ? await knRes.json() : [];

    return {
      status: 'connected',
      username,
      datasetsCount: Array.isArray(datasets) ? datasets.length : 0,
      notebooksCount: Array.isArray(kernels) ? kernels.length : 0,
      competitionsCount: null,
      highlightedWork: [
        ...(Array.isArray(datasets) ? datasets.slice(0, 3).map((d) => `Dataset: ${d.title || d.ref}`) : []),
        ...(Array.isArray(kernels) ? kernels.slice(0, 3).map((k) => `Notebook: ${k.title || k.ref}`) : []),
      ],
      note: 'Synced via official Kaggle REST API.',
      lastSyncedAt: new Date(),
    };
  } catch (err) {
    return {
      status: 'error',
      username,
      datasetsCount: null,
      notebooksCount: null,
      competitionsCount: null,
      highlightedWork: [],
      note: `Kaggle API request failed (${err.message}).`,
      lastSyncedAt: null,
    };
  }
}

export function buildLinkedInStatus({ profileUrl = '', headline = '', experience = [], education = [], claimedSkills = [] }) {
  const oauthConfigured = Boolean(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET);
  return {
    status: experience.length || education.length || claimedSkills.length ? 'manual' : oauthConfigured ? 'connected' : 'restricted',
    profileUrl: String(profileUrl || '').trim(),
    headline: String(headline || '').trim(),
    experience,
    education,
    claimedSkills,
    note: oauthConfigured
      ? 'LinkedIn OAuth credentials detected. Structured experience/skills beyond openid/profile require manual verification.'
      : 'LinkedIn does not grant open public API access to full experience/skills without approved partner access. Add verified details manually — SkillBridge never scrapes LinkedIn.',
    lastSyncedAt: new Date(),
  };
}

/**
 * Unify all connected platform evidence and surface honest inconsistencies
 * between claimed skills and demonstrated/verified evidence.
 */
export function buildUnifiedTechnicalProfile(profile, repoAnalyses = [], competencyProfile = null) {
  const claimedSet = new Set();
  const claimedDetails = [];

  for (const s of profile?.skills || []) {
    claimedSet.add(s.name.toLowerCase());
    claimedDetails.push({ name: s.name, source: 'Onboarding / Profile', claimedLevel: s.proficiency });
  }
  for (const ls of profile?.platformConnections?.linkedin?.claimedSkills || []) {
    if (!claimedSet.has(ls.toLowerCase())) {
      claimedSet.add(ls.toLowerCase());
      claimedDetails.push({ name: ls, source: 'LinkedIn (manual)', claimedLevel: 'claimed' });
    }
  }

  const demonstratedSet = new Set();
  const implementedSet = new Set();
  const verifiedSet = new Set();

  for (const ev of profile?.evidenceSkills || []) {
    const key = ev.name.toLowerCase();
    if (ev.tier === 'demonstrated') demonstratedSet.add(key);
    if (ev.tier === 'verified') {
      verifiedSet.add(key);
      demonstratedSet.add(key);
    }
  }

  for (const analysis of repoAnalyses) {
    for (const se of analysis.skillEvidence || []) {
      const key = se.skill.toLowerCase();
      if (se.evidenceState === 'implemented') implementedSet.add(key);
      if (se.evidenceState === 'comprehension_verified') demonstratedSet.add(key);
      if (se.evidenceState === 'independently_verified') verifiedSet.add(key);
    }
  }

  for (const hr of profile?.platformConnections?.hackerrank?.verifiedSkills || []) {
    verifiedSet.add(hr.toLowerCase());
  }

  // Detect honest inconsistencies
  const inconsistencies = [];
  for (const item of claimedDetails) {
    const key = item.name.toLowerCase();
    const isStrongClaim = ['proficient', 'advanced', 'claimed'].includes(item.claimedLevel);
    const hasRepoProof = implementedSet.has(key);
    const hasEvalProof = demonstratedSet.has(key) || verifiedSet.has(key);

    if (isStrongClaim && !hasRepoProof && !hasEvalProof) {
      inconsistencies.push({
        skill: item.name,
        source: item.source,
        claimedLevel: item.claimedLevel,
        finding: `Listed as ${item.claimedLevel} on ${item.source}, with no GitHub implementation or passed assessment evidence yet.`,
        suggestedAction: 'Take a Knowledge or Development assessment to verify independently.',
      });
    }
  }

  // Also flag repository-implemented skills missing from the user's claimed profile
  const undocumentedRepoSkills = [];
  for (const impl of implementedSet) {
    if (!claimedSet.has(impl)) {
      undocumentedRepoSkills.push(impl);
    }
  }

  return {
    platforms: {
      github: {
        status: profile?.github?.username ? 'connected' : 'disconnected',
        username: profile?.github?.username || '',
        reposAnalyzed: repoAnalyses.length,
        lastSyncedAt: profile?.github?.lastSyncedAt || null,
      },
      leetcode: {
        status: profile?.leetcode?.username ? 'connected' : 'disconnected',
        username: profile?.leetcode?.username || '',
        totalSolved: profile?.leetcode?.totalSolved || 0,
        lastSyncedAt: profile?.leetcode?.lastSyncedAt || null,
      },
      linkedin: profile?.platformConnections?.linkedin || { status: 'disconnected' },
      hackerrank: profile?.platformConnections?.hackerrank || { status: 'disconnected' },
      kaggle: profile?.platformConnections?.kaggle || { status: 'disconnected' },
    },
    counts: {
      claimed: claimedDetails.length,
      implementedInCode: implementedSet.size,
      demonstratedOrVerified: new Set([...demonstratedSet, ...verifiedSet]).size,
      totalEvaluations: competencyProfile?.totalEvaluations || 0,
    },
    inconsistencies: inconsistencies.slice(0, 8),
    undocumentedRepoSkills: undocumentedRepoSkills.slice(0, 8),
  };
}
