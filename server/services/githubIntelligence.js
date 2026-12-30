import { gunzipSync } from 'node:zlib';
import { decryptSecret, neutralizePromptContent } from './cryptoVault.js';
import { analyzeRepositoryWithGemini } from './geminiService.js';
import { cacheGet, cacheSet } from './redisClient.js';

const IGNORE_REGEX = /(node_modules|dist|build|\.git|package-lock\.json|yarn\.lock|pnpm-lock\.yaml|\.min\.js|__pycache__|\.venv|coverage|\.next)/i;
const SOURCE_EXT = /\.(js|jsx|ts|tsx|mjs|cjs|py|java|go|sql|prisma)$/i;

const FRAMEWORK_MAP = {
  react: 'React',
  'react-dom': 'React',
  'react-router-dom': 'React Router',
  next: 'Next.js',
  express: 'Express',
  mongoose: 'MongoDB / Mongoose',
  prisma: 'Prisma ORM',
  sequelize: 'SQL / Sequelize',
  pg: 'PostgreSQL',
  mysql2: 'MySQL',
  ioredis: 'Redis',
  redis: 'Redis',
  bullmq: 'BullMQ',
  tailwindcss: 'Tailwind CSS',
  'framer-motion': 'Framer Motion',
  axios: 'Axios',
  jsonwebtoken: 'JWT Auth',
  bcrypt: 'bcrypt Auth',
  zod: 'Zod Validation',
  jest: 'Jest Testing',
  vitest: 'Vitest Testing',
  fastapi: 'FastAPI',
  flask: 'Flask',
  django: 'Django',
  torch: 'PyTorch',
  pandas: 'pandas',
  'scikit-learn': 'scikit-learn',
};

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
  return `GitHub rate limit reached (resets ${whenText}). Add a free GitHub PAT via "Add OAuth token" or set GITHUB_TOKEN in server/.env (5,000 req/hr).`;
}

export function normalizeRepoFullName(raw = '') {
  const cleaned = String(raw || '')
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/\/+$/, '');
  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length < 2) return '';
  return `${parts[0]}/${parts[1]}`;
}

function ghHeaders(encryptedToken) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'SkillBridge-Atlas-RepoIntelligence',
  };
  const userToken = decryptSecret(encryptedToken);
  const envToken = (process.env.GITHUB_TOKEN || '').trim();
  const token = userToken || envToken;
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function classifyLayer(path = '', content = '') {
  const p = path.toLowerCase();
  if (/(\.test\.|\.spec\.|__tests__)/.test(p)) return 'test';
  if (/(auth|jwt|oauth|login|session)/.test(p) || /scrypt|bcrypt|jwt\.verify|Authorization/.test(content)) return 'auth';
  if (/(model|schema|\.prisma|\.sql|migration)/.test(p) || /mongoose\.Schema|CREATE TABLE/.test(content)) return 'database';
  if (/(route|controller|middleware)/.test(p) || /Router\(\)|app\.(get|post|put|delete)\(/.test(content)) return 'backend';
  if (/(service|util|helper|lib|queue|worker)/.test(p)) return 'service';
  if (/(component|page|view|App\.|main\.)/.test(p) || /export (default )?function [A-Z]|useState\(|useEffect\(/.test(content)) return 'frontend';
  if (/(config|vite\.config|package\.json|Dockerfile)/.test(p)) return 'config';
  return 'other';
}

function extractModuleDetails(content = '') {
  const imports = [];
  const impRegex = /import\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|require\(\s*['"]([^'"]+)['"]\s*\)/g;
  let m;
  while ((m = impRegex.exec(content)) !== null) {
    imports.push(m[1] || m[2]);
  }

  const exports = [];
  const expRegex = /export\s+(?:async\s+)?(?:function|const|class|let)\s+(\w+)/g;
  while ((m = expRegex.exec(content)) !== null) {
    exports.push(m[1]);
  }

  const functions = [];
  const fnRegex = /(?:async\s+)?function\s+(\w+)\s*\(|const\s+(\w+)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g;
  while ((m = fnRegex.exec(content)) !== null) {
    const fn = m[1] || m[2];
    if (fn && !functions.includes(fn)) functions.push(fn);
  }

  const concepts = [];
  if (/try\s*\{[\s\S]{0,400}catch/.test(content)) concepts.push('Error Handling');
  if (/async\s+|await\s+|Promise\./.test(content)) concepts.push('Asynchronous Flow');
  if (/Router\(\)|app\.(get|post|put|delete)\(/.test(content)) concepts.push('REST Routing');
  if (/mongoose\.Schema|new Schema/.test(content)) concepts.push('Database Schemas');
  if (/scrypt|bcrypt|createCipheriv|jwt|Bearer/i.test(content)) concepts.push('Auth & Security');
  if (/useState|useEffect|useMemo|createContext/.test(content)) concepts.push('React State & Hooks');
  if (/fetch\(|axios\./.test(content)) concepts.push('API Communication');
  if (/redis|cache|bullmq|Queue/i.test(content)) concepts.push('Caching / Queues');
  if (/CREATE TABLE|SELECT\s+[\s\S]{0,60}FROM/i.test(content)) concepts.push('SQL Queries');

  const lines = content.split('\n').filter((l) => l.trim()).length;
  const complexity = lines > 140 || concepts.length >= 4 ? 'complex' : lines > 45 || concepts.length >= 2 ? 'moderate' : 'simple';

  return {
    imports: [...new Set(imports)].slice(0, 12),
    exports: [...new Set(exports)].slice(0, 10),
    functions: functions.slice(0, 10),
    concepts,
    complexity,
  };
}

function resolveImportTarget(fromPath, impSpec, allPaths) {
  if (!impSpec.startsWith('.')) return null;
  const baseParts = fromPath.split('/').slice(0, -1);
  for (const part of impSpec.split('/')) {
    if (part === '.') continue;
    if (part === '..') baseParts.pop();
    else baseParts.push(part);
  }
  const stem = baseParts.join('/');
  return allPaths.find((p) => p === stem || p.startsWith(`${stem}.`) || p.startsWith(`${stem}/index.`)) || null;
}

function buildDeterministicRepoQuestions(repoFullName, analyzedFiles, structureSummary) {
  const pick = (pred) => analyzedFiles.find(pred) || analyzedFiles[0];
  const anyFile = pick((f) => f.layer === 'frontend' || f.layer === 'backend') || { path: 'README.md', functions: [], excerpt: '' };
  const fnFile = pick((f) => f.functions.length > 0) || anyFile;
  const apiFile = pick((f) => f.layer === 'backend' || f.concepts.includes('REST Routing')) || anyFile;
  const complexFile = pick((f) => f.complexity === 'complex' || f.layer === 'database' || f.layer === 'auth') || anyFile;
  const svcFile = pick((f) => f.layer === 'service' || f.concepts.includes('API Communication')) || anyFile;
  const optFile = pick((f) => f.complexity !== 'simple') || anyFile;

  return [
    {
      id: 'rq_1',
      category: 'purpose',
      prompt: `Why does \`${anyFile.path}\` exist in ${repoFullName}, and which architectural layer depends on it most?`,
      filePath: anyFile.path,
      codeRef: anyFile.excerpt.split('\n').slice(0, 8).join('\n'),
      focusConcepts: anyFile.concepts.length ? anyFile.concepts : ['Modularity'],
    },
    {
      id: 'rq_2',
      category: 'function_explain',
      prompt: fnFile.functions[0]
        ? `Walk through \`${fnFile.functions[0]}()\` in \`${fnFile.path}\` — what inputs does it expect, what invariants does it protect, and what does it return?`
        : `Explain the core logic implemented inside \`${fnFile.path}\` step by step.`,
      filePath: fnFile.path,
      codeRef: fnFile.excerpt.split('\n').slice(0, 10).join('\n'),
      focusConcepts: fnFile.concepts.length ? fnFile.concepts : ['Code Comprehension'],
    },
    {
      id: 'rq_3',
      category: 'api_flow',
      prompt: structureSummary.backendRoutes.length > 0
        ? `Trace what happens end-to-end when an endpoint in \`${apiFile.path}\` is called — from request validation through database or external calls to the response.`
        : `Trace how data flows out of \`${apiFile.path}\` when triggered by a user interaction.`,
      filePath: apiFile.path,
      codeRef: apiFile.excerpt.split('\n').slice(0, 10).join('\n'),
      focusConcepts: ['REST APIs', 'Data Flow'],
    },
    {
      id: 'rq_4',
      category: 'approach_rationale',
      prompt: `Why might this particular implementation approach have been chosen in \`${complexFile.path}\` instead of a simpler alternative?`,
      filePath: complexFile.path,
      codeRef: complexFile.excerpt.split('\n').slice(0, 8).join('\n'),
      focusConcepts: complexFile.concepts.length ? complexFile.concepts : ['Trade-offs'],
    },
    {
      id: 'rq_5',
      category: 'failure_mode',
      prompt: `What would happen to the rest of ${repoFullName} if \`${svcFile.path}\` threw an unexpected exception, timed out, or returned malformed data?`,
      filePath: svcFile.path,
      codeRef: svcFile.excerpt.split('\n').slice(0, 8).join('\n'),
      focusConcepts: ['Error Handling', 'Resilience'],
    },
    {
      id: 'rq_6',
      category: 'optimization',
      prompt: `If traffic or file size grew 10×, how would you optimise or redesign \`${optFile.path}\` without hurting readability?`,
      filePath: optFile.path,
      codeRef: optFile.excerpt.split('\n').slice(0, 8).join('\n'),
      focusConcepts: ['Architecture', 'Scalability'],
    },
  ];
}

function parseTarGzFiles(gzBuffer, maxFiles = 200) {
  const tar = gunzipSync(gzBuffer);
  const files = [];
  let offset = 0;
  while (offset + 512 <= tar.length && files.length < maxFiles) {
    const nameRaw = tar.subarray(offset, offset + 100).toString('utf8').replace(/\0.*$/, '');
    if (!nameRaw) break;
    const sizeOct = tar.subarray(offset + 124, offset + 136).toString('utf8').replace(/\0.*$/, '').trim();
    const typeFlag = tar.subarray(offset + 156, offset + 157).toString('utf8');
    const prefix = tar.subarray(offset + 345, offset + 500).toString('utf8').replace(/\0.*$/, '');
    const size = parseInt(sizeOct || '0', 8) || 0;
    const dataStart = offset + 512;
    const dataEnd = dataStart + size;
    const fullName = prefix ? `${prefix}/${nameRaw}` : nameRaw;
    // Strip top-level GitHub archive wrapper folder (<repo>-<branch>/)
    const relPath = fullName.split('/').slice(1).join('/');
    if (
      (typeFlag === '0' || typeFlag === '' || typeFlag === '\0') &&
      relPath &&
      !relPath.includes('..') &&
      !relPath.startsWith('/') &&
      !IGNORE_REGEX.test(relPath) &&
      size < 80000 &&
      dataEnd <= tar.length
    ) {
      files.push({
        path: relPath,
        size,
        content: tar.subarray(dataStart, dataEnd).toString('utf8'),
      });
    }
    offset = dataStart + Math.ceil(size / 512) * 512;
  }
  return files;
}

async function fetchPublicRepoViaTarball(repoFullName) {
  const cacheKey = `sb:gh-tar:${repoFullName}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  for (const branch of ['main', 'master']) {
    const url = `https://codeload.github.com/${repoFullName}/tar.gz/refs/heads/${branch}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SkillBridge-RepoIntelligence' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) continue;
    const arrBuf = await res.arrayBuffer();
    if (arrBuf.byteLength > 8 * 1024 * 1024) {
      throw new Error('Repository archive is too large to analyze automatically.');
    }
    const entries = parseTarGzFiles(Buffer.from(arrBuf));
    if (entries.length === 0) continue;
    const payload = { branch, entries };
    await cacheSet(cacheKey, payload, 900);
    return payload;
  }
  throw new Error(`Could not download public archive for "${repoFullName}". Check that the repository exists and is public (or add an access token for private repos).`);
}

function buildAnalysisFromSourceEntries({
  repoFullName,
  repoMeta,
  branch,
  allBlobPaths,
  manifestDeps,
  manifestFrameworks,
  pkgPath,
  analyzedFiles,
  newlyAnalyzed,
  skippedUnchanged,
  rateLimitRemaining,
  rateLimitReset,
}) {
  const folders = [
    ...new Set(
      allBlobPaths.map((p) => p.split('/').slice(0, -1).join('/')).filter(Boolean),
    ),
  ].slice(0, 30);

  const allTargetPaths = analyzedFiles.map((f) => f.path);
  const structureSummary = {
    totalFiles: allBlobPaths.length,
    folders,
    frontendComponents: analyzedFiles.filter((f) => f.layer === 'frontend').map((f) => f.path),
    routingFiles: allBlobPaths.filter((p) => /(route|router|App\.)/i.test(p)).slice(0, 12),
    backendRoutes: analyzedFiles.filter((f) => f.layer === 'backend').map((f) => f.path),
    controllers: allBlobPaths.filter((p) => /controller/i.test(p)).slice(0, 10),
    middleware: allBlobPaths.filter((p) => /middleware/i.test(p)).slice(0, 10),
    services: analyzedFiles.filter((f) => f.layer === 'service').map((f) => f.path),
    databaseSchemas: analyzedFiles.filter((f) => f.layer === 'database').map((f) => f.path),
    authModules: analyzedFiles.filter((f) => f.layer === 'auth').map((f) => f.path),
    apiClients: analyzedFiles.filter((f) => f.concepts.includes('API Communication')).map((f) => f.path),
    errorHandlers: analyzedFiles.filter((f) => f.concepts.includes('Error Handling')).map((f) => f.path),
  };

  const relationships = [];
  for (const f of analyzedFiles) {
    for (const imp of f.imports || []) {
      const target = resolveImportTarget(f.path, imp, allTargetPaths);
      if (target && target !== f.path) {
        relationships.push({ from: f.path, to: target, kind: 'imports' });
      }
    }
  }

  const skillEvidenceMap = new Map();
  const addEvidence = (skill, state, complexity, filePath, detail) => {
    const key = skill.toLowerCase();
    const rank = { detected: 1, implemented: 2, comprehension_verified: 3, independently_verified: 4 };
    const existing = skillEvidenceMap.get(key);
    if (existing) {
      if (rank[state] > rank[existing.evidenceState]) existing.evidenceState = state;
      if (complexity === 'complex' || (complexity === 'moderate' && existing.complexity === 'simple')) {
        existing.complexity = complexity;
      }
      if (filePath && existing.references.length < 3) {
        existing.references.push({ filePath, detail });
      }
    } else {
      skillEvidenceMap.set(key, {
        skill,
        evidenceState: state,
        complexity,
        references: filePath ? [{ filePath, detail }] : [],
      });
    }
  };

  manifestFrameworks.forEach((fw) => addEvidence(fw, 'detected', 'simple', pkgPath || 'package.json', 'Listed in project dependencies'));
  for (const f of analyzedFiles) {
    for (const c of f.concepts) {
      addEvidence(c, 'implemented', f.complexity, f.path, `Observed inside ${f.layer} module (${f.complexity})`);
    }
  }

  return {
    folders,
    structureSummary,
    relationships,
    skillEvidenceMap,
    manifestDeps,
    manifestFrameworks,
    repoMeta,
    branch,
    newlyAnalyzed,
    skippedUnchanged,
    rateLimitRemaining,
    rateLimitReset,
    repoFullName,
  };
}

export async function runDeepRepositoryAnalysis({
  repoFullName,
  encryptedToken = '',
  previousAnalysis = null,
}) {
  const headers = ghHeaders(encryptedToken);

  let usedTarballFallback = false;
  let repoMeta = { name: repoFullName.split('/')[1] || repoFullName, html_url: `https://github.com/${repoFullName}`, description: '', language: '' };
  let branch = 'main';
  let allBlobPaths = [];
  const dependencies = new Set();
  const frameworks = new Set();
  let pkgPath = '';
  const analyzedFiles = [];
  let newlyAnalyzed = 0;
  let skippedUnchanged = 0;
  let rateLimitRemaining = null;
  let rateLimitReset = null;

  const repoRes = await fetch(`https://api.github.com/repos/${repoFullName}`, {
    headers,
    signal: AbortSignal.timeout(12000),
  });
  rateLimitRemaining = repoRes.headers.get('x-ratelimit-remaining');
  rateLimitReset = repoRes.headers.get('x-ratelimit-reset');

  if (repoRes.status === 401) throw new Error('GitHub rejected the saved token (401). Update or remove it under "Access Token".');
  if (repoRes.status === 404) throw new Error(`Repository "${repoFullName}" not found or inaccessible.`);

  if (repoRes.status === 403) {
    // Public archive fallback — avoids GitHub REST API 60 req/hr limit cleanly!
    usedTarballFallback = true;
    const tar = await fetchPublicRepoViaTarball(repoFullName);
    branch = tar.branch;
    allBlobPaths = tar.entries.map((e) => e.path);

    const pkgEntry = tar.entries.find((e) => e.path === 'package.json' || e.path.endsWith('/package.json'));
    if (pkgEntry) {
      pkgPath = pkgEntry.path;
      try {
        const pkg = JSON.parse(pkgEntry.content);
        Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }).forEach((d) => {
          dependencies.add(d);
          if (FRAMEWORK_MAP[d]) frameworks.add(FRAMEWORK_MAP[d]);
        });
      } catch { /* ignore */ }
    }
    const reqEntry = tar.entries.find((e) => e.path.endsWith('requirements.txt'));
    if (reqEntry) {
      reqEntry.content.split('\n').forEach((line) => {
        const pkg = line.trim().split(/[=<>!~]/)[0].trim().toLowerCase();
        if (pkg && !pkg.startsWith('#')) {
          dependencies.add(pkg);
          if (FRAMEWORK_MAP[pkg]) frameworks.add(FRAMEWORK_MAP[pkg]);
        }
      });
    }

    const sourceEntries = tar.entries.filter((e) => SOURCE_EXT.test(e.path) && e.size < 60000).slice(0, 14);
    for (const item of sourceEntries) {
      const details = extractModuleDetails(item.content);
      const layer = classifyLayer(item.path, item.content);
      analyzedFiles.push({
        path: item.path,
        sha: '',
        size: item.size,
        language: item.path.split('.').pop(),
        layer,
        imports: details.imports,
        exports: details.exports,
        functions: details.functions,
        concepts: details.concepts,
        complexity: details.complexity,
        excerpt: item.content.split('\n').slice(0, 50).join('\n').slice(0, 2200),
        lastAnalyzedAt: new Date(),
      });
      newlyAnalyzed += 1;
    }
  } else {
    if (!repoRes.ok) throw new Error(`GitHub repository lookup failed (${repoRes.status}).`);
    repoMeta = await repoRes.json();
    branch = repoMeta.default_branch || 'main';

    const treeRes = await fetch(
      `https://api.github.com/repos/${repoFullName}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
      { headers, signal: AbortSignal.timeout(12000) },
    );
    if (!treeRes.ok) throw new Error(`Unable to inspect repository structure (${treeRes.status}).`);
    const treeJson = await treeRes.json();
    const blobs = (treeJson.tree || []).filter((item) => item.type === 'blob' && !IGNORE_REGEX.test(item.path));
    allBlobPaths = blobs.map((b) => b.path);

    const pkgBlob = blobs.find((b) => b.path === 'package.json' || b.path.endsWith('/package.json'));
    if (pkgBlob) {
      pkgPath = pkgBlob.path;
      try {
        const pRes = await fetch(
          `https://api.github.com/repos/${repoFullName}/contents/${encodeRepoPath(pkgBlob.path)}?ref=${encodeURIComponent(branch)}`,
          { headers, signal: AbortSignal.timeout(12000) },
        );
        if (pRes.ok) {
          const pJson = await pRes.json();
          const pkg = JSON.parse(Buffer.from(pJson.content || '', 'base64').toString('utf8'));
          Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) }).forEach((d) => {
            dependencies.add(d);
            if (FRAMEWORK_MAP[d]) frameworks.add(FRAMEWORK_MAP[d]);
          });
        }
      } catch { /* ignore */ }
    }

    const reqBlob = blobs.find((b) => b.path.endsWith('requirements.txt'));
    if (reqBlob) {
      try {
        const rRes = await fetch(
          `https://api.github.com/repos/${repoFullName}/contents/${encodeRepoPath(reqBlob.path)}?ref=${encodeURIComponent(branch)}`,
          { headers, signal: AbortSignal.timeout(12000) },
        );
        if (rRes.ok) {
          const rJson = await rRes.json();
          Buffer.from(rJson.content || '', 'base64').toString('utf8').split('\n').forEach((line) => {
            const pkg = line.trim().split(/[=<>!~]/)[0].trim().toLowerCase();
            if (pkg && !pkg.startsWith('#')) {
              dependencies.add(pkg);
              if (FRAMEWORK_MAP[pkg]) frameworks.add(FRAMEWORK_MAP[pkg]);
            }
          });
        }
      } catch { /* ignore */ }
    }

    const prevByPath = new Map((previousAnalysis?.files || []).map((f) => [f.path, f]));
    const targetFiles = blobs.filter((b) => SOURCE_EXT.test(b.path) && (b.size || 0) < 60000).slice(0, 14);

    for (const item of targetFiles) {
      const prev = prevByPath.get(item.path);
      if (prev && prev.sha && prev.sha === item.sha) {
        analyzedFiles.push(prev);
        skippedUnchanged += 1;
        continue;
      }
      const fRes = await fetch(
        `https://api.github.com/repos/${repoFullName}/contents/${encodeRepoPath(item.path)}?ref=${encodeURIComponent(branch)}`,
        { headers, signal: AbortSignal.timeout(12000) },
      );
      if (!fRes.ok) continue;
      const fJson = await fRes.json();
      if (!fJson.content) continue;
      const content = Buffer.from(fJson.content, 'base64').toString('utf8');
      const details = extractModuleDetails(content);
      const layer = classifyLayer(item.path, content);
      analyzedFiles.push({
        path: item.path,
        sha: item.sha,
        size: item.size || content.length,
        language: item.path.split('.').pop(),
        layer,
        imports: details.imports,
        exports: details.exports,
        functions: details.functions,
        concepts: details.concepts,
        complexity: details.complexity,
        excerpt: content.split('\n').slice(0, 50).join('\n').slice(0, 2200),
        lastAnalyzedAt: new Date(),
      });
      newlyAnalyzed += 1;
    }
  }

  const built = buildAnalysisFromSourceEntries({
    repoFullName,
    repoMeta,
    branch,
    allBlobPaths,
    manifestDeps: dependencies,
    manifestFrameworks: frameworks,
    pkgPath,
    analyzedFiles,
    newlyAnalyzed,
    skippedUnchanged,
    rateLimitRemaining,
    rateLimitReset,
  });
  const { folders, structureSummary, relationships, skillEvidenceMap } = built;

  const fileSnippets = analyzedFiles
    .slice(0, 5)
    .map((f) => `FILE: ${f.path} [${f.layer}]\nCODE:\n${neutralizePromptContent(f.excerpt, 1000)}`)
    .join('\n\n---\n\n');

  const geminiResult = await analyzeRepositoryWithGemini({
    repoFullName,
    structureSummary,
    dependencies: Array.from(dependencies),
    fileSnippets,
  });

  const architecturalPatterns = geminiResult?.architecturalPatterns?.length
    ? geminiResult.architecturalPatterns
    : [
        ...(structureSummary.backendRoutes.length && structureSummary.services.length ? ['Layered route/service separation'] : []),
        ...(structureSummary.frontendComponents.length ? ['Component-based frontend'] : []),
        ...(structureSummary.databaseSchemas.length ? ['Explicit data schema layer'] : []),
        ...(structureSummary.authModules.length ? ['Dedicated authentication module'] : []),
      ];

  const questions =
    geminiResult?.questions?.length >= 4
      ? geminiResult.questions.map((q, idx) => ({
          id: `rq_ai_${idx + 1}`,
          category: q.category || 'purpose',
          prompt: q.prompt,
          filePath: q.filePath || analyzedFiles[0]?.path || '',
          codeRef: (analyzedFiles.find((f) => f.path === q.filePath)?.excerpt || '').split('\n').slice(0, 8).join('\n'),
          focusConcepts: q.focusConcepts || [],
        }))
      : buildDeterministicRepoQuestions(repoFullName, analyzedFiles, structureSummary);

  const aiSummary =
    geminiResult?.aiSummary ||
    `Inspected ${analyzedFiles.length} key source files${usedTarballFallback ? ' via public archive snapshot' : ''} across ${folders.length} folders in ${repoFullName}. Detected ${frameworks.size} frameworks and mapped ${relationships.length} internal module dependencies.`;

  return {
    repoFullName,
    repoName: repoMeta.name,
    defaultBranch: branch,
    htmlUrl: repoMeta.html_url,
    description: repoMeta.description || '',
    structureSummary,
    languages: [...new Set([repoMeta.language, ...analyzedFiles.map((f) => f.language)].filter(Boolean))],
    frameworks: Array.from(frameworks),
    dependencies: Array.from(dependencies).slice(0, 40),
    architecturalPatterns,
    relationships: relationships.slice(0, 40),
    files: analyzedFiles,
    skillEvidence: Array.from(skillEvidenceMap.values()),
    questions,
    aiSummary,
    aiSource: geminiResult ? 'gemini' : 'static_analyzer',
    incrementalStats: {
      analyzedFiles: newlyAnalyzed,
      skippedUnchangedFiles: skippedUnchanged,
    },
    rateLimitRemaining: rateLimitRemaining !== null ? Number(rateLimitRemaining) : null,
    rateLimitResetAt: rateLimitReset ? new Date(Number(rateLimitReset) * 1000) : null,
    analyzedAt: new Date(),
  };
}
