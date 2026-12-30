import { generateKnowledgeQuestionsWithGemini } from './geminiService.js';

function collectRepoFiles(profile) {
  const files = [];
  for (const repo of profile?.github?.repositories || []) {
    for (const f of repo.files || []) {
      files.push({
        repo: repo.fullName || repo.name,
        path: f.path,
        language: f.language || repo.language || 'code',
        excerpt: f.excerpt || '',
        detectedTech: repo.detectedTech || [],
      });
    }
  }
  return files;
}

function collectDetectedTech(profile) {
  const set = new Set();
  for (const s of profile?.skills || []) set.add(s.name);
  for (const l of profile?.github?.detectedLanguages || []) set.add(l);
  for (const r of profile?.github?.repositories || []) {
    for (const t of r.detectedTech || []) set.add(t);
  }
  for (const m of profile?.learningMaterials || []) {
    for (const t of m.detectedTopics || []) set.add(t);
  }
  return Array.from(set);
}

/**
 * Determine adaptive difficulty honestly from real LeetCode profile & past attempts.
 */
export function selectAdaptiveDifficulty({ track, profile, competencyProfile }) {
  const existing = competencyProfile?.adaptiveDifficulty?.[track] || 'foundational';

  if (track === 'algorithm' && profile?.leetcode?.username) {
    const { mediumSolved = 0, hardSolved = 0, totalSolved = 0 } = profile.leetcode;
    if (hardSolved >= 15 || mediumSolved >= 60) return 'advanced';
    if (mediumSolved >= 15 || totalSolved >= 50) return 'intermediate';
    return 'foundational';
  }

  return existing;
}

/**
 * Track 1 — Adaptive Knowledge Assessment (all 5 required question formats)
 */
export async function buildKnowledgeAssessment({ profile, difficulty }) {
  const repoFiles = collectRepoFiles(profile);
  const detectedTech = collectDetectedTech(profile);
  const materials = profile?.learningMaterials || [];

  // Try Gemini generation first when API key is configured
  const aiGenerated = await generateKnowledgeQuestionsWithGemini({
    difficulty,
    repoFiles,
    detectedTech,
    materials,
  });

  if (aiGenerated && Array.isArray(aiGenerated.questions) && aiGenerated.questions.length >= 4) {
    const sourceRefs = aiGenerated.questions
      .filter((q) => q.sourceRef)
      .map((q) => q.sourceRef);
    return {
      title: aiGenerated.title || `Adaptive Knowledge Check (${difficulty})`,
      difficulty,
      aiSource: 'gemini',
      sourceRefs,
      questions: aiGenerated.questions.map((q, idx) => ({
        ...q,
        id: q.id || `kq_${idx + 1}`,
        indexLabel: String(idx + 1).padStart(2, '0'),
      })),
    };
  }

  // Real source-grounded deterministic builder referencing actual repo files & uploaded materials
  const primaryFile = repoFiles[0] || null;
  const secondaryFile = repoFiles[1] || primaryFile;
  const primaryMaterial = materials[0] || null;
  const primaryTech = detectedTech[0] || 'JavaScript';

  const comprehensionSnippet = primaryFile
    ? primaryFile.excerpt.split('\n').slice(0, 22).join('\n')
    : `async function loadProfile(id) {\n  if (!id) throw new Error('Missing id');\n  const record = await db.findById(id);\n  return record ? { ok: true, data: record } : { ok: false, data: null };\n}`;

  const materialSentence = primaryMaterial
    ? primaryMaterial.content.split(/[.!\n]+/).map((s) => s.trim()).find((s) => s.length > 35) || primaryMaterial.content.slice(0, 140)
    : null;

  const questions = [
    {
      id: 'k_mcq',
      indexLabel: '01',
      type: 'mcq',
      difficulty,
      skill: primaryTech,
      competency: 'conceptual',
      prompt: detectedTech.includes('Express') || detectedTech.includes('REST APIs')
        ? 'An API route receives a request body missing a required email field before reaching MongoDB. Which status code and shape represent the cleanest boundary?'
        : `When handling user input in ${primaryTech}, what is the safest place to enforce validation rules?`,
      codeSnippet: '',
      sourceRef: primaryFile
        ? { kind: 'github_file', repo: primaryFile.repo, path: primaryFile.path, label: `${primaryFile.repo} · ${primaryFile.path}` }
        : { kind: 'detected_tech', repo: '', path: '', label: `Detected tech: ${primaryTech}` },
      options: [
        { id: 'a', label: 'Trust client-side validation completely to keep handlers short.' },
        { id: 'b', label: 'Validate early at the server/entry boundary and return explicit structured errors (e.g., HTTP 400).' },
        { id: 'c', label: 'Catch database driver exceptions and return 200 OK with an empty object.' },
      ],
      correctOptionId: 'b',
      explanation: 'Validating at the boundary prevents malformed data from reaching persistence layers and gives callers actionable field-level feedback.',
    },
    {
      id: 'k_output',
      indexLabel: '02',
      type: 'output_prediction',
      difficulty,
      skill: 'JavaScript',
      competency: 'codeComprehension',
      prompt: difficulty === 'advanced'
        ? 'What exact order is printed by this microtask vs macrotask snippet?'
        : 'Predict the exact console output of this code snippet.',
      codeSnippet:
        difficulty === 'advanced'
          ? `console.log('A');\nsetTimeout(() => console.log('B'), 0);\nPromise.resolve().then(() => console.log('C'));\nconsole.log('D');`
          : `const items = [1, 2, 3];\nconst result = items.map(n => n * 2).filter(n => n > 2);\nconsole.log(result.join(','));`,
      sourceRef: { kind: 'detected_tech', repo: '', path: '', label: `Adaptive ${difficulty} execution trace` },
      options:
        difficulty === 'advanced'
          ? [
              { id: 'a', label: 'A, B, C, D' },
              { id: 'b', label: 'A, D, C, B' },
              { id: 'c', label: 'A, C, D, B' },
            ]
          : [
              { id: 'a', label: '2,4,6' },
              { id: 'b', label: '4,6' },
              { id: 'c', label: '2,3' },
            ],
      correctOptionId: 'b',
      explanation:
        difficulty === 'advanced'
          ? 'Synchronous logs run first (A, D), microtasks (Promise.then -> C) drain next before the next macrotask tick (setTimeout -> B).'
          : 'map produces [2, 4, 6], and filter(n => n > 2) keeps [4, 6], joined as "4,6".',
    },
    {
      id: 'k_debug',
      indexLabel: '03',
      type: 'debugging',
      difficulty,
      skill: primaryTech,
      competency: 'debugging',
      prompt: secondaryFile
        ? `Comparing error-safety patterns against ${secondaryFile.path}, identify the bug in this async handler.`
        : 'Identify the subtle bug preventing this handler from returning 404 on missing records.',
      codeSnippet: `async function fetchRecord(req, res) {\n  const doc = Model.findById(req.params.id);\n  if (!doc) {\n    return res.status(404).json({ error: 'Not found' });\n  }\n  return res.json({ data: doc });\n}`,
      sourceRef: secondaryFile
        ? { kind: 'github_file', repo: secondaryFile.repo, path: secondaryFile.path, label: `${secondaryFile.repo} · ${secondaryFile.path}` }
        : { kind: 'detected_tech', repo: '', path: '', label: 'Async debugging check' },
      options: [
        { id: 'a', label: 'findById is missing await, so doc holds a truthy Query object instead of the document or null.' },
        { id: 'b', label: 'res.json cannot send objects nested under a data property.' },
        { id: 'c', label: 'req.params.id must always be converted with parseInt().' },
      ],
      correctOptionId: 'a',
      explanation: 'Without await, Model.findById returns a Mongoose Query/Promise which is always truthy — bypassing the 404 branch entirely.',
    },
    {
      id: 'k_comp',
      indexLabel: '04',
      type: 'code_comprehension',
      difficulty,
      skill: primaryFile?.language || primaryTech,
      competency: 'codeComprehension',
      prompt: primaryFile
        ? `Inspect this excerpt from ${primaryFile.repo}/${primaryFile.path}. Which statement best describes its responsibility and one improvement worth watching?`
        : 'Inspect this excerpt. Which statement best describes what happens when loadProfile receives an empty id?',
      codeSnippet: comprehensionSnippet,
      sourceRef: primaryFile
        ? { kind: 'github_file', repo: primaryFile.repo, path: primaryFile.path, label: `${primaryFile.repo} · ${primaryFile.path}` }
        : { kind: 'detected_tech', repo: '', path: '', label: 'Core code comprehension' },
      options: primaryFile
        ? [
            { id: 'a', label: 'It should never be refactored or documented regardless of file growth.' },
            { id: 'b', label: 'Keep side effects and boundary validation explicit so callers can test and reason about this module in isolation.' },
            { id: 'c', label: 'Wrap the entire file in an empty catch block to silence all errors.' },
          ]
        : [
            { id: 'a', label: 'It returns { ok: false, data: null } immediately.' },
            { id: 'b', label: 'It rejects the returned Promise with Error("Missing id") before calling db.findById.' },
            { id: 'c', label: 'It queries db.findById(undefined) first and throws later.' },
          ],
      correctOptionId: 'b',
      explanation: primaryFile
        ? 'Keeping clear boundaries and explicit error propagation makes repository modules maintainable and straightforward to verify with tests.'
        : 'Inside an async function, throwing synchronously rejects the returned Promise immediately — preventing an unnecessary database lookup.',
    },
    {
      id: 'k_concept',
      indexLabel: '05',
      type: 'conceptual',
      difficulty,
      skill: primaryMaterial?.detectedTopics?.[0] || 'System Architecture',
      competency: 'architecture',
      prompt: primaryMaterial
        ? `Drawing from your uploaded material "${primaryMaterial.title}" ("${materialSentence}"), explain one concrete trade-off or failure mode engineers must manage when applying this concept in production.`
        : 'When scaling a web API from a student project to real users, describe one trade-off between caching responses (e.g., Redis) and always querying the primary database.',
      codeSnippet: primaryMaterial ? primaryMaterial.content.slice(0, 420) : '',
      sourceRef: primaryMaterial
        ? { kind: 'learning_material', repo: '', path: primaryMaterial.filename || primaryMaterial.title, label: `Material: ${primaryMaterial.title}` }
        : { kind: 'detected_tech', repo: '', path: '', label: 'Architecture trade-off' },
      rubricHints: ['latency', 'stale data / invalidation', 'consistency', 'memory / cost'],
      sampleAnswer:
        'Caching cuts read latency and database load, at the cost of stale data if invalidation rules miss an update. You must choose TTLs and invalidate explicitly on writes.',
      explanation:
        'Strong reasoning weighs latency and load benefits directly against staleness, cache invalidation complexity, and fallback behavior when cache is unavailable.',
    },
  ];

  return {
    title: primaryFile
      ? `Knowledge Check · Grounded in ${primaryFile.repo}`
      : primaryMaterial
        ? `Knowledge Check · Grounded in ${primaryMaterial.title}`
        : `Adaptive Knowledge Check (${difficulty})`,
    difficulty,
    aiSource: primaryFile || primaryMaterial ? 'source_analyzer' : 'deterministic',
    sourceRefs: questions.map((q) => q.sourceRef).filter(Boolean),
    questions,
  };
}

/**
 * Track 2 — Algorithm (DSA) Bank calibrated by LeetCode profile & prior performance
 */
const ALGORITHM_BANK = [
  {
    id: 'dsa_two_sum',
    difficulty: 'foundational',
    topic: 'Hash Table',
    title: 'Two Sum Indices',
    entryName: 'twoSum',
    statement:
      'Given an array of integers `nums` and an integer `target`, return the two distinct indices `[i, j]` (`i < j`) such that `nums[i] + nums[j] === target`. Return `[]` if no pair exists.',
    constraints: [
      '2 <= nums.length <= 10^5 (handle empty or short arrays gracefully)',
      'Numbers may be negative or duplicated',
      'Target O(n) time with a hash Map',
    ],
    examples: [
      { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]' },
      { input: 'nums = [3, 3], target = 6', output: '[0, 1]' },
    ],
    starterCode: `function twoSum(nums, target) {
  // Return [i, j] with i < j, or [] if no pair matches
  const seen = new Map();
  
}`,
    tests: [
      { name: 'Basic pair', args: [[2, 7, 11, 15], 9], expected: [0, 1], displayInput: '[2,7,11,15], 9', isEdgeCase: false },
      { name: 'Middle indices', args: [[3, 2, 4], 6], expected: [1, 2], displayInput: '[3,2,4], 6', isEdgeCase: false },
      { name: 'Duplicate values', args: [[3, 3], 6], expected: [0, 1], displayInput: '[3,3], 6', isEdgeCase: true },
      { name: 'Negative integers', args: [[-3, 4, 3, 90], 0], expected: [0, 2], displayInput: '[-3,4,3,90], 0', isEdgeCase: true },
      { name: 'No valid pair', args: [[1, 2, 3], 10], expected: [], displayInput: '[1,2,3], 10', isEdgeCase: true },
    ],
  },
  {
    id: 'dsa_longest_substring',
    difficulty: 'intermediate',
    topic: 'Sliding Window',
    title: 'Longest Substring Without Repeating Characters',
    entryName: 'lengthOfLongestSubstring',
    statement:
      'Given a string `s`, return the length of the longest contiguous substring containing no repeated characters.',
    constraints: [
      '0 <= s.length <= 10^5',
      'Include whitespace and punctuation properly',
      'Aim for O(n) sliding window with index tracking',
    ],
    examples: [
      { input: 's = "abcabcbb"', output: '3 ("abc")' },
      { input: 's = "pwwkew"', output: '3 ("wke")' },
    ],
    starterCode: `function lengthOfLongestSubstring(s) {
  // Use a sliding window to run in O(n) time
  
}`,
    tests: [
      { name: 'Standard repeat', args: ['abcabcbb'], expected: 3, displayInput: '"abcabcbb"', isEdgeCase: false },
      { name: 'Middle restart', args: ['pwwkew'], expected: 3, displayInput: '"pwwkew"', isEdgeCase: false },
      { name: 'All identical', args: ['bbbbb'], expected: 1, displayInput: '"bbbbb"', isEdgeCase: true },
      { name: 'Empty string', args: [''], expected: 0, displayInput: '""', isEdgeCase: true },
      { name: 'Jump back guard', args: ['abba'], expected: 2, displayInput: '"abba"', isEdgeCase: true },
    ],
  },
  {
    id: 'dsa_merge_intervals',
    difficulty: 'advanced',
    topic: 'Intervals',
    title: 'Merge Overlapping Intervals',
    entryName: 'mergeIntervals',
    statement:
      'Given an array of `[start, end]` intervals, merge all overlapping or touching intervals and return the non-overlapping result sorted by start time.',
    constraints: [
      '0 <= intervals.length <= 10^4',
      'Do not mutate input interval pairs unexpectedly',
      'Aim for O(n log n) time via sorting',
    ],
    examples: [
      { input: '[[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]' },
      { input: '[[1,4],[4,5]]', output: '[[1,5]]' },
    ],
    starterCode: `function mergeIntervals(intervals) {
  if (!Array.isArray(intervals) || intervals.length === 0) return [];
  
}`,
    tests: [
      { name: 'Multiple overlaps', args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]], displayInput: '[[1,3],[2,6],[8,10],[15,18]]', isEdgeCase: false },
      { name: 'Touching boundary', args: [[[1, 4], [4, 5]]], expected: [[1, 5]], displayInput: '[[1,4],[4,5]]', isEdgeCase: true },
      { name: 'Unsorted input', args: [[[6, 8], [1, 3], [2, 4]]], expected: [[1, 4], [6, 8]], displayInput: '[[6,8],[1,3],[2,4]]', isEdgeCase: true },
      { name: 'Contained interval', args: [[[1, 10], [2, 5]]], expected: [[1, 10]], displayInput: '[[1,10],[2,5]]', isEdgeCase: true },
      { name: 'Empty input', args: [[]], expected: [], displayInput: '[]', isEdgeCase: true },
    ],
  },
];

export function buildAlgorithmAssessment({ profile, difficulty }) {
  const weakTopics = profile?.leetcode?.weakTopics || [];
  const candidate =
    ALGORITHM_BANK.find((p) => p.difficulty === difficulty) ||
    ALGORITHM_BANK.find((p) => weakTopics.some((w) => w.toLowerCase().includes(p.topic.toLowerCase()))) ||
    ALGORITHM_BANK[0];

  return {
    title: candidate.title,
    difficulty: candidate.difficulty,
    aiSource: 'deterministic',
    sourceRefs: profile?.leetcode?.username
      ? [{
          kind: 'leetcode_profile',
          repo: '',
          path: profile.leetcode.username,
          label: `LeetCode @${profile.leetcode.username} (${profile.leetcode.totalSolved} solved)`,
        }]
      : [],
    problem: {
      id: candidate.id,
      topic: candidate.topic,
      title: candidate.title,
      difficulty: candidate.difficulty,
      entryName: candidate.entryName,
      statement: candidate.statement,
      constraints: candidate.constraints,
      examples: candidate.examples,
      starterCode: candidate.starterCode,
      tests: candidate.tests,
    },
  };
}

/**
 * Track 3 — Practical Development Implementation Tasks grounded in repo features
 */
const DEV_TASKS = [
  {
    id: 'dev_pagination',
    difficulty: 'foundational',
    matchTech: ['REST APIs', 'MongoDB', 'SQL', 'React', 'JavaScript'],
    title: 'Implement Safe API Pagination Helper',
    featureType: 'API Utility & Validation',
    entryName: 'paginateResults',
    brief:
      'Build `paginateResults(items, page, pageSize)` to slice datasets safely for a production API endpoint. Guard against invalid page numbers, non-array inputs, and oversized page sizes.',
    requirements: [
      'Throw an Error if `items` is not an array.',
      'Clamp `page` to at least 1 and default non-numeric values to 1.',
      'Clamp `pageSize` between 1 and 50 (default 10 when invalid or missing).',
      'Return `{ data, meta: { page, pageSize, totalItems, totalPages, hasNext, hasPrev } }`.',
    ],
    acceptanceCriteria: [
      'Returns exact sliced subset and accurate pagination metadata.',
      'Throws clear error when given non-array input.',
      'Clamps out-of-range page sizes to prevent unbounded payloads.',
      'Handles empty arrays gracefully (`totalPages: 0`, `hasNext: false`).',
    ],
    starterCode: `function paginateResults(items, page = 1, pageSize = 10) {
  // Implement defensive validation, clamping, slicing, and meta object
  
}`,
    tests: [
      {
        name: 'Standard page 2 slice',
        args: [['a', 'b', 'c', 'd', 'e'], 2, 2],
        expected: { data: ['c', 'd'], meta: { page: 2, pageSize: 2, totalItems: 5, totalPages: 3, hasNext: true, hasPrev: true } },
        displayInput: 'items(5), page=2, pageSize=2',
        isEdgeCase: false,
      },
      {
        name: 'Final page metadata',
        args: [[1, 2, 3], 2, 2],
        expected: { data: [3], meta: { page: 2, pageSize: 2, totalItems: 3, totalPages: 2, hasNext: false, hasPrev: true } },
        displayInput: '[1,2,3], page=2, pageSize=2',
        isEdgeCase: false,
      },
      {
        name: 'Clamps oversized pageSize',
        args: [[1, 2], 1, 500],
        expected: { data: [1, 2], meta: { page: 1, pageSize: 50, totalItems: 2, totalPages: 1, hasNext: false, hasPrev: false } },
        displayInput: '[1,2], page=1, pageSize=500',
        isEdgeCase: true,
      },
      {
        name: 'Handles empty dataset',
        args: [[], 1, 10],
        expected: { data: [], meta: { page: 1, pageSize: 10, totalItems: 0, totalPages: 0, hasNext: false, hasPrev: false } },
        displayInput: '[], page=1, pageSize=10',
        isEdgeCase: true,
      },
      {
        name: 'Rejects non-array input',
        args: ['not-an-array', 1, 10],
        expectError: true,
        expectedDescription: 'Throws Error on non-array input',
        displayInput: '"not-an-array", 1, 10',
        isEdgeCase: true,
      },
    ],
  },
  {
    id: 'dev_auth_header',
    difficulty: 'intermediate',
    matchTech: ['Authentication', 'Express', 'Node.js'],
    title: 'Implement Bearer Token Guard Parser',
    featureType: 'Auth Middleware Core',
    entryName: 'parseAuthHeader',
    brief:
      'Implement `parseAuthHeader(headers)` used inside authentication middleware. Extract and validate Bearer tokens strictly before passing requests to protected routes.',
    requirements: [
      'Read `authorization` or `Authorization` case-insensitively from `headers`.',
      'Return `{ ok: true, token }` only when scheme is strictly `Bearer` and token is a non-empty string with no whitespace and length >= 10.',
      'Return `{ ok: false, status: 401, error }` on missing header, wrong scheme, malformed spacing, or short token.',
      'Handle null/undefined `headers` cleanly without crashing.',
    ],
    acceptanceCriteria: [
      'Accepts valid Bearer tokens regardless of header key casing.',
      'Rejects Basic auth, blank tokens, and short tokens with status 401.',
      'Never throws unhandled TypeErrors when headers object is missing.',
    ],
    starterCode: `function parseAuthHeader(headers) {
  // Return { ok: true, token } or { ok: false, status: 401, error: '...' }
  
}`,
    tests: [
      {
        name: 'Valid lowercase authorization header',
        args: [{ authorization: 'Bearer abcdef123456' }],
        expected: { ok: true, token: 'abcdef123456' },
        displayInput: '{ authorization: "Bearer abcdef123456" }',
        isEdgeCase: false,
      },
      {
        name: 'Valid capitalized Authorization header',
        args: [{ Authorization: 'Bearer token_value_99' }],
        expected: { ok: true, token: 'token_value_99' },
        displayInput: '{ Authorization: "Bearer token_value_99" }',
        isEdgeCase: false,
      },
      {
        name: 'Rejects missing header object',
        args: [null],
        expected: { ok: false, status: 401, error: 'Missing Authorization header' },
        displayInput: 'null',
        isEdgeCase: true,
      },
      {
        name: 'Rejects non-Bearer scheme',
        args: [{ authorization: 'Basic abcdef123456' }],
        expected: { ok: false, status: 401, error: 'Invalid auth scheme' },
        displayInput: '{ authorization: "Basic abcdef123456" }',
        isEdgeCase: true,
      },
      {
        name: 'Rejects short token',
        args: [{ authorization: 'Bearer short' }],
        expected: { ok: false, status: 401, error: 'Malformed bearer token' },
        displayInput: '{ authorization: "Bearer short" }',
        isEdgeCase: true,
      },
    ],
  },
];

export function buildDevelopmentAssessment({ profile, difficulty }) {
  const detectedTech = collectDetectedTech(profile);
  const repoFiles = collectRepoFiles(profile);

  const authMatch = detectedTech.some((t) => ['Express', 'Node.js', 'Authentication'].includes(t));
  const selected =
    (difficulty !== 'foundational' || authMatch ? DEV_TASKS[1] : DEV_TASKS[0]) || DEV_TASKS[0];

  const contextFile = repoFiles[0] || null;

  return {
    title: selected.title,
    difficulty: selected.difficulty,
    aiSource: contextFile ? 'source_analyzer' : 'deterministic',
    sourceRefs: contextFile
      ? [{ kind: 'github_file', repo: contextFile.repo, path: contextFile.path, label: `${contextFile.repo} · ${contextFile.path}` }]
      : [],
    task: {
      ...selected,
      repoContext: contextFile
        ? {
            repo: contextFile.repo,
            path: contextFile.path,
            excerpt: contextFile.excerpt.split('\n').slice(0, 24).join('\n'),
          }
        : null,
    },
  };
}
