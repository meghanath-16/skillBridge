import { decryptSecret } from './cryptoVault.js';

const CODE_EXTENSIONS = /\.(js|jsx|ts|tsx|mjs|py|sql|java|go|rs)$/i;
const IGNORE_PATHS = /(node_modules|dist|build|\.git|package-lock\.json|yarn\.lock|\.min\.js|__pycache__|migrations)/i;

const TECH_PATTERNS = [
  ['React', /\breact\b|jsx|useState|useEffect/i],
  ['Express', /\bexpress\b|Router\(\)|app\.get\(/i],
  ['Node.js', /node:|require\(|process\.env/i],
  ['MongoDB', /mongoose|mongodb|Schema\(/i],
  ['SQL', /\bSELECT\b[\s\S]{0,80}\bFROM\b|\bCREATE TABLE\b/i],
  ['Python', /\bdef\s+\w+\(|import\s+pandas|fastapi|flask/i],
  ['PyTorch', /torch\.nn|import\s+torch/i],
  ['TypeScript', /interface\s+\w+|:\s*(string|number|boolean)/i],
  ['Docker', /Dockerfile|docker-compose/i],
  ['Authentication', /jwt|bcrypt|scrypt|Authorization|Bearer/i],
  ['REST APIs', /app\.(get|post|put|delete)\(|fetch\(/i],
  ['Testing', /describe\(|expect\(|pytest/i],
];

function detectTechFromText(text = '') {
  const found = [];
  for (const [label, re] of TECH_PATTERNS) {
    if (re.test(text)) found.push(label);
  }
  return found;
}

function encodeRepoPath(filePath = '') {
  return String(filePath).split('/').map(encodeURIComponent).join('/');
}

function formatRateLimitMessage(res) {
  const reset = res.headers.get('x-ratelimit-reset');
  let whenText = 'shortly';
  if (reset) {
    const mins = Math.max(1, Math.ceil((Number(reset) * 1000 - Date.now()) / 60000));
    whenText = `in ~${mins} min`;
  }
  return `GitHub's public lookup limit resets ${whenText}. You can still analyze any public repository immediately on the GitHub page by entering owner/repo, or add a free access token for private repos.`;
}

function ghHeaders(encryptedToken = '') {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'SkillBridge-Atlas-Evaluator',
  };
  const userToken = encryptedToken ? decryptSecret(encryptedToken) : '';
  const envToken = (process.env.GITHUB_TOKEN || '').trim();
  const token = userToken || envToken;
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

/**
 * Fetch real public GitHub repositories, languages, and actual source file excerpts.
 */
export async function fetchGitHubEvidence(rawUsername, encryptedToken = '') {
  const username = String(rawUsername || '')
    .trim()
    .replace(/^@/, '')
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .split('/')[0];

  if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
    throw new Error('Please enter a valid GitHub username.');
  }

  const headers = ghHeaders(encryptedToken);
  const reposRes = await fetch(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=8&type=owner`,
    { headers, signal: AbortSignal.timeout(12000) },
  );

  if (reposRes.status === 401) {
    throw new Error('GitHub rejected the saved token (401). Update or clear it under "Add OAuth token".');
  }
  if (reposRes.status === 404) {
    throw new Error(`GitHub user "${username}" was not found.`);
  }
  if (reposRes.status === 403 && reposRes.headers.get('x-ratelimit-remaining') === '0') {
    throw new Error(formatRateLimitMessage(reposRes));
  }
  if (reposRes.status === 403) {
    throw new Error(formatRateLimitMessage(reposRes));
  }
  if (!reposRes.ok) {
    throw new Error(`GitHub API error (${reposRes.status}).`);
  }

  const rawRepos = await reposRes.json();
  const nonForks = rawRepos.filter((r) => !r.fork).slice(0, 5);
  const selectedRepos = nonForks.length > 0 ? nonForks : rawRepos.slice(0, 4);

  const detectedLangSet = new Set();
  const repositories = [];
  let fetchedFilesTotal = 0;

  for (const repo of selectedRepos) {
    if (repo.language) detectedLangSet.add(repo.language);
    const repoTech = new Set(repo.language ? [repo.language] : []);
    const files = [];

    if (fetchedFilesTotal < 4) {
      try {
        const branch = repo.default_branch || 'main';
        const treeRes = await fetch(
          `https://api.github.com/repos/${repo.full_name}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
          { headers, signal: AbortSignal.timeout(12000) },
        );
        if (treeRes.ok) {
          const treeJson = await treeRes.json();
          const codeFiles = (treeJson.tree || [])
            .filter(
              (item) =>
                item.type === 'blob' &&
                CODE_EXTENSIONS.test(item.path) &&
                !IGNORE_PATHS.test(item.path) &&
                (item.size || 0) < 40000,
            )
            .slice(0, 1);

          for (const item of codeFiles) {
            if (fetchedFilesTotal >= 4) break;
            const fileRes = await fetch(
              `https://api.github.com/repos/${repo.full_name}/contents/${encodeRepoPath(item.path)}?ref=${encodeURIComponent(branch)}`,
              { headers, signal: AbortSignal.timeout(12000) },
            );
            if (!fileRes.ok) continue;
            const fileJson = await fileRes.json();
            if (!fileJson.content) continue;
            const decoded = Buffer.from(fileJson.content, 'base64').toString('utf8');
            const excerpt = decoded.split('\n').slice(0, 75).join('\n').slice(0, 2800);
            detectTechFromText(`${item.path}\n${excerpt}`).forEach((t) => {
              repoTech.add(t);
              detectedLangSet.add(t);
            });
            files.push({
              path: item.path,
              language: repo.language || item.path.split('.').pop(),
              excerpt,
              size: item.size || decoded.length,
            });
            fetchedFilesTotal += 1;
          }
        }
      } catch {
        // Skip unreadable tree gracefully while preserving repo metadata
      }
    }

    repositories.push({
      name: repo.name,
      fullName: repo.full_name,
      description: repo.description || '',
      language: repo.language || '',
      htmlUrl: repo.html_url,
      stars: repo.stargazers_count || 0,
      defaultBranch: repo.default_branch || 'main',
      detectedTech: Array.from(repoTech),
      files,
    });
  }

  return {
    username,
    lastSyncedAt: new Date(),
    detectedLanguages: Array.from(detectedLangSet),
    repositories,
  };
}

/**
 * Fetch real public LeetCode solved counts & topic breakdown via GraphQL.
 */
export async function fetchLeetCodeEvidence(rawUsername) {
  const username = String(rawUsername || '')
    .trim()
    .replace(/^@/, '')
    .replace(/^https?:\/\/leetcode\.com\/(u\/)?/i, '')
    .split('/')[0];

  if (!/^[a-zA-Z0-9_-]{1,40}$/.test(username)) {
    throw new Error('Please enter a valid LeetCode username.');
  }

  const query = `
    query skillBridgeLeetCode($username: String!) {
      matchedUser(username: $username) {
        username
        profile { ranking }
        submitStatsGlobal {
          acSubmissionNum { difficulty count }
        }
        tagProblemCounts {
          fundamental { tagName problemsSolved }
          intermediate { tagName problemsSolved }
          advanced { tagName problemsSolved }
        }
      }
    }
  `;

  const res = await fetch('https://leetcode.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com',
      'User-Agent': 'SkillBridge-Atlas-Evaluator',
    },
    body: JSON.stringify({ query, variables: { username } }),
  });

  if (!res.ok) {
    throw new Error(`LeetCode GraphQL returned status ${res.status}.`);
  }

  const json = await res.json();
  const user = json?.data?.matchedUser;
  if (!user) {
    throw new Error(`LeetCode user "${username}" was not found.`);
  }

  const stats = user.submitStatsGlobal?.acSubmissionNum || [];
  const getCount = (diff) => stats.find((s) => s.difficulty === diff)?.count || 0;

  const allTags = [
    ...(user.tagProblemCounts?.fundamental || []),
    ...(user.tagProblemCounts?.intermediate || []),
    ...(user.tagProblemCounts?.advanced || []),
  ];
  const sorted = [...allTags].sort((a, b) => b.problemsSolved - a.problemsSolved);
  const strongTopics = sorted.slice(0, 4).filter((t) => t.problemsSolved > 0).map((t) => t.tagName);
  const coreTopics = ['Dynamic Programming', 'Graphs', 'Trees', 'Sliding Window', 'Binary Search', 'Hash Table'];
  const weakTopics = coreTopics.filter((topic) => {
    const found = allTags.find((t) => t.tagName.toLowerCase() === topic.toLowerCase());
    return !found || found.problemsSolved < 3;
  }).slice(0, 3);

  return {
    username: user.username,
    lastSyncedAt: new Date(),
    totalSolved: getCount('All'),
    easySolved: getCount('Easy'),
    mediumSolved: getCount('Medium'),
    hardSolved: getCount('Hard'),
    ranking: user.profile?.ranking || null,
    strongTopics,
    weakTopics,
  };
}

export function extractMaterialTopics(content = '') {
  return detectTechFromText(content);
}
