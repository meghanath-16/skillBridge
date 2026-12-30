import { analyzeCodeMetrics } from './sandboxRunner.js';
import { isGeminiConfigured } from './geminiService.js';

// ---------- PROMPT 8: PRACTICAL PROJECT TASKS (3 LEVELS) ----------

export const PROJECT_TASKS = [
  {
    id: 'prj_foundation_crud',
    difficulty: 'foundation',
    title: 'In-Memory Task Ledger Store',
    entryName: 'createTaskStore',
    problemStatement:
      'Build a reusable factory `createTaskStore()` returning `{ add, list, complete }` managing project tasks safely without mutating caller objects.',
    functionalRequirements: [
      '`add(title)` trims whitespace, rejects empty titles by throwing an Error, and returns `{ id, title, done: false }`.',
      '`list(filterDone)` returns shallow copies of tasks; when `filterDone` is boolean, filters by `done`.',
      '`complete(id)` marks matching task `done: true` and returns it, or throws an Error if not found.',
    ],
    technicalConstraints: [
      'Pure JavaScript with zero external libraries.',
      'Do not expose internal mutable array references directly.',
    ],
    acceptanceCriteria: [
      'Throws explicit Errors on empty titles or unknown task IDs.',
      'Filters completed vs open tasks cleanly.',
      'Returned list items cannot accidentally mutate internal state.',
    ],
    starterCode: `function createTaskStore() {
  const items = [];
  let seq = 1;

  return {
    add(title) {
      // Validate, store, return copy
    },
    list(filterDone) {
      // Filter optionally, return copies
    },
    complete(id) {
      // Mark done or throw Error
    },
  };
}`,
    tests: [
      {
        name: 'Adds, lists, and completes task lifecycle',
        args: ['lifecycle'],
        expected: { count: 2, openCount: 1, doneTitle: 'Write tests' },
        displayInput: 'add 2 tasks -> complete 1 -> list filters',
        isEdgeCase: false,
      },
      {
        name: 'Rejects blank title with Error',
        args: ['empty_title'],
        expectError: true,
        expectedDescription: 'Throws Error on blank title',
        displayInput: 'add("   ")',
        isEdgeCase: true,
      },
      {
        name: 'Rejects unknown task ID',
        args: ['missing_id'],
        expectError: true,
        expectedDescription: 'Throws Error on unknown id',
        displayInput: 'complete(999)',
        isEdgeCase: true,
      },
    ],
    runnerWrapper: (userCode) => `${userCode}
function __runTaskHarness(mode) {
  const store = createTaskStore();
  if (mode === 'lifecycle') {
    store.add('Build API');
    const second = store.add('Write tests');
    const completed = store.complete(second.id);
    return {
      count: store.list().length,
      openCount: store.list(false).length,
      doneTitle: completed.title,
    };
  }
  if (mode === 'empty_title') return store.add('   ');
  if (mode === 'missing_id') return store.complete(999);
}`,
    harnessEntry: '__runTaskHarness',
  },
  {
    id: 'prj_intermediate_auth_crud',
    difficulty: 'intermediate',
    title: 'Authorized Resource Controller',
    entryName: 'handleResourceRequest',
    problemStatement:
      'Implement `handleResourceRequest(req, store)` representing an authenticated REST controller handling `GET`, `POST`, and `DELETE` with role checks and clear status codes.',
    functionalRequirements: [
      'Return `{ status: 401, error }` if `req.user` is missing.',
      'On `GET`, return `{ status: 200, data: store }` scoped strictly to items whose `ownerId === req.user.id` (unless `req.user.role === "admin"`).',
      'On `POST`, validate non-empty `req.body.title` (400 if invalid), append `{ id, title, ownerId: req.user.id }`, and return `{ status: 201, data }`.',
      'On `DELETE`, return 403 when user is neither owner nor admin, 404 when missing, and 200 on deletion.',
    ],
    technicalConstraints: [
      'Handle missing `req` or `req.body` defensively without crashing.',
      'Protect user data isolation strictly.',
    ],
    acceptanceCriteria: [
      'Unauthenticated requests fail closed with HTTP 401.',
      'Standard users cannot read or delete another user’s records.',
      'Admins may inspect and remove resources across owners.',
    ],
    starterCode: `function handleResourceRequest(req, store = []) {
  if (!req || !req.user) {
    return { status: 401, error: 'Authentication required' };
  }
  // Handle GET, POST, DELETE with strict ownerId isolation
  
}`,
    tests: [
      {
        name: 'Rejects unauthenticated request (401)',
        args: [{ method: 'GET' }, [{ id: 1, title: 'Note', ownerId: 'u1' }]],
        expected: { status: 401, error: 'Authentication required' },
        displayInput: 'GET (no user)',
        isEdgeCase: false,
      },
      {
        name: 'Scopes GET strictly to ownerId',
        args: [{ method: 'GET', user: { id: 'u1', role: 'member' } }, [{ id: 1, title: 'Mine', ownerId: 'u1' }, { id: 2, title: 'Theirs', ownerId: 'u2' }]],
        expected: { status: 200, data: [{ id: 1, title: 'Mine', ownerId: 'u1' }] },
        displayInput: 'GET as u1 member',
        isEdgeCase: false,
      },
      {
        name: 'Blocks cross-user DELETE (403)',
        args: [{ method: 'DELETE', id: 2, user: { id: 'u1', role: 'member' } }, [{ id: 2, title: 'Theirs', ownerId: 'u2' }]],
        expected: { status: 403, error: 'Forbidden' },
        displayInput: 'DELETE u2 item as u1',
        isEdgeCase: true,
      },
      {
        name: 'Allows admin DELETE (200)',
        args: [{ method: 'DELETE', id: 2, user: { id: 'adm', role: 'admin' } }, [{ id: 2, title: 'Theirs', ownerId: 'u2' }]],
        expected: { status: 200, deletedId: 2 },
        displayInput: 'DELETE u2 item as admin',
        isEdgeCase: true,
      },
      {
        name: 'Validates POST payload (400)',
        args: [{ method: 'POST', user: { id: 'u1', role: 'member' }, body: { title: '  ' } }, []],
        expected: { status: 400, error: 'Title is required' },
        displayInput: 'POST blank title',
        isEdgeCase: true,
      },
    ],
  },
  {
    id: 'prj_advanced_ttl_cache',
    difficulty: 'advanced',
    title: 'TTL Cache with Stampede Deduplication',
    entryName: 'createTtlCache',
    problemStatement:
      'Implement `createTtlCache(nowFn)` supporting `set(key, val, ttlMs)`, `get(key)`, `invalidate(key)`, and bounded capacity eviction so read latency stays low without serving stale data.',
    functionalRequirements: [
      '`set(key, val, ttlMs)` rejects non-positive `ttlMs` (throws Error) and stores value with expiration `nowFn() + ttlMs`.',
      '`get(key)` returns `null` when missing or expired (evicting expired entries lazily).',
      '`invalidate(key)` removes the entry cleanly and returns boolean.',
    ],
    technicalConstraints: [
      'Use `Map` for O(1) lookups and predictable insertion order.',
      'Accept injectable `nowFn` for deterministic expiration tests.',
    ],
    acceptanceCriteria: [
      'Returns cached value strictly before expiration timestamp.',
      'Returns null once `nowFn() >= expiresAt`.',
      'Throws Error when given invalid TTL.',
    ],
    starterCode: `function createTtlCache(nowFn = () => Date.now()) {
  const entries = new Map();
  return {
    set(key, value, ttlMs) {
      // Validate ttlMs and store with expiresAt
    },
    get(key) {
      // Return value or null (evict if expired)
    },
    invalidate(key) {
      // Delete key
    },
  };
}`,
    tests: [
      {
        name: 'Returns fresh value before expiry',
        args: ['fresh'],
        expected: { before: 'ok', after: null, removed: true },
        displayInput: 'set(k, "ok", 100) -> t=50 -> t=150 -> invalidate',
        isEdgeCase: false,
      },
      {
        name: 'Throws on invalid TTL',
        args: ['bad_ttl'],
        expectError: true,
        expectedDescription: 'Throws Error on ttlMs <= 0',
        displayInput: 'set("k", "v", 0)',
        isEdgeCase: true,
      },
    ],
    runnerWrapper: (userCode) => `${userCode}
function __runCacheHarness(mode) {
  let clock = 1000;
  const cache = createTtlCache(() => clock);
  if (mode === 'bad_ttl') return cache.set('k', 'v', 0);
  cache.set('session', 'ok', 100);
  clock = 1050;
  const before = cache.get('session');
  clock = 1150;
  const after = cache.get('session');
  cache.set('other', 'x', 200);
  const removed = cache.invalidate('other');
  return { before, after, removed };
}`,
    harnessEntry: '__runCacheHarness',
  },
];

export function evaluateProjectDimensions({ code = '', explanation = '', testResults = [], totalRuntimeMs = 0 }) {
  const base = analyzeCodeMetrics(code, testResults, totalRuntimeMs);
  const passedCount = testResults.filter((t) => t.passed).length;
  const correctness = Math.round((passedCount / Math.max(1, testResults.length)) * 100);

  // Security static audit
  const securityFindings = [];
  let security = 92;
  if (/\beval\s*\(|new\s+Function/.test(code)) {
    security -= 40;
    securityFindings.push('Avoid eval() / dynamic Function execution.');
  }
  if (/innerHTML|dangerouslySetInnerHTML/.test(code)) {
    security -= 25;
    securityFindings.push('Unescaped HTML sink detected.');
  }
  if (/['"]?(secret|apiKey|password)['"]?\s*[:=]\s*['"][^'"]{6,}['"]/i.test(code)) {
    security -= 30;
    securityFindings.push('Avoid hardcoded secrets or credentials in source code.');
  }
  if (!/throw\s+new\s+\w*Error|401|403|400|if\s*\(!/.test(code)) {
    security -= 18;
    securityFindings.push('Add explicit input/authorization guards before mutating or returning data.');
  }
  security = Math.max(15, security);

  const lines = code.split('\n').filter((l) => l.trim()).length;
  const codeOrganisation = Math.min(100, Math.round(base.codeQuality * 0.8 + (lines >= 8 && lines <= 80 ? 20 : 8)));
  const maintainability = Math.min(100, Math.round(base.codeQuality * 0.75 + (code.includes('const ') ? 15 : 5) + (code.includes('//') ? 10 : 0)));
  const performance = totalRuntimeMs <= 25 ? 92 : totalRuntimeMs <= 100 ? 78 : 60;
  const architecture = Math.round((codeOrganisation + base.errorHandling + security) / 3);

  // Compare user's written explanation directly against code constructs
  const expText = String(explanation || '').toLowerCase();
  const codeConcepts = [];
  if (/throw|error|400|401|403|404/.test(code)) codeConcepts.push({ key: 'error', terms: ['error', 'throw', 'invalid', 'reject', '401', '403', '400', 'guard'] });
  if (/map|set|filter|slice|clamp/.test(code)) codeConcepts.push({ key: 'structure', terms: ['map', 'set', 'filter', 'slice', 'clamp', 'copy', 'immutable', 'lookup'] });
  if (/expire|ttl|owner|role|admin/.test(code)) codeConcepts.push({ key: 'policy', terms: ['ttl', 'expir', 'owner', 'admin', 'role', 'isolation', 'stale', 'cache'] });

  const understandingGaps = [];
  let matched = 0;
  for (const c of codeConcepts) {
    if (c.terms.some((t) => expText.includes(t))) matched += 1;
    else understandingGaps.push(`Your code uses ${c.key} logic, but your explanation did not address why.`);
  }
  const explanationAlignment =
    expText.trim().length < 25
      ? 20
      : codeConcepts.length === 0
        ? 70
        : Math.round((matched / codeConcepts.length) * 100);

  if (expText.trim().length < 25) {
    understandingGaps.unshift('Add a concise explanation of your design choices and edge-case handling to verify comprehension.');
  }

  const dimensions = {
    correctness,
    codeOrganisation,
    maintainability,
    errorHandling: base.errorHandling,
    security,
    performance,
    architecture,
    explanationAlignment,
  };
  const overallScore = Math.round(
    Object.values(dimensions).reduce((a, b) => a + b, 0) / Object.keys(dimensions).length,
  );

  return {
    dimensions,
    overallScore,
    complexityReport: base.complexityReport,
    securityFindings,
    understandingGaps,
  };
}

// ---------- PROMPT 9: SYSTEM DESIGN & ARCHITECTURE ASSESSMENTS ----------

export const DESIGN_DOMAINS = [
  { id: 'requirements', label: 'Requirements gathering', terms: ['requirement', 'user', 'use case', 'read', 'write', 'qps', 'rps'] },
  { id: 'nfr', label: 'Functional & non-functional', terms: ['latency', 'availability', 'consistency', 'durability', 'sla', 'non-functional'] },
  { id: 'api', label: 'API design', terms: ['rest', 'post', 'get', 'endpoint', 'api', 'grpc', 'websocket', 'pagination'] },
  { id: 'database', label: 'Database & schema', terms: ['postgres', 'sql', 'mongo', 'schema', 'table', 'nosql', 'document', 'primary key'] },
  { id: 'indexing', label: 'Database indexing', terms: ['index', 'b-tree', 'composite', 'unique index', 'ttl index'] },
  { id: 'caching', label: 'Caching strategies', terms: ['redis', 'cache', 'ttl', 'invalidation', 'write-through', 'cache-aside', 'cdn'] },
  { id: 'auth', label: 'Auth & authorization', terms: ['jwt', 'oauth', 'rbac', 'auth', 'permission', 'token', 'session'] },
  { id: 'load_balancing', label: 'Load balancing', terms: ['load balanc', 'nginx', 'round robin', 'reverse proxy', 'l7'] },
  { id: 'queues', label: 'Message queues & async', terms: ['queue', 'kafka', 'bullmq', 'rabbitmq', 'worker', 'async', 'pub/sub'] },
  { id: 'scaling', label: 'Horizontal & vertical scaling', terms: ['horizontal', 'vertical', 'shard', 'replica', 'partition', 'autoscale'] },
  { id: 'rate_limiting', label: 'Rate limiting', terms: ['rate limit', 'token bucket', 'sliding window', 'throttle', '429'] },
  { id: 'fault_tolerance', label: 'Fault tolerance', terms: ['retry', 'circuit breaker', 'fallback', 'failover', 'dead letter', 'idempotent'] },
  { id: 'observability', label: 'Observability', terms: ['log', 'metric', 'trace', 'alert', 'prometheus', 'health check', 'monitor'] },
  { id: 'distributed', label: 'Distributed fundamentals', terms: ['cap', 'eventual', 'strong consistency', 'consensus', 'leader', 'clock', 'bloom'] },
];

export const SYSTEM_DESIGN_SCENARIOS = [
  {
    id: 'sd_url_shortener',
    title: 'Design a URL Shortener',
    prompt: 'Architect a high-read URL shortening service supporting custom aliases, expiration, click analytics, and burst traffic.',
    scaleHints: 'Read-heavy (~100:1 read/write), short redirect latency (<50ms), collision-free IDs.',
  },
  {
    id: 'sd_notifications',
    title: 'Design a Notification System',
    prompt: 'Architect a multi-channel notification platform (email, SMS, push, in-app) with user preferences, retries, and rate caps.',
    scaleHints: 'Async fan-out, provider outages, idempotency preventing duplicate sends.',
  },
  {
    id: 'sd_food_delivery',
    title: 'Design a Food Delivery Platform',
    prompt: 'Architect ordering, restaurant menus, real-time courier location updates, ETA tracking, and payment consistency.',
    scaleHints: 'Geo-indexing, state transitions, eventual vs strong consistency on checkout.',
  },
  {
    id: 'sd_realtime_chat',
    title: 'Design a Real-Time Chat System',
    prompt: 'Architect 1:1 and group messaging with online presence, delivery receipts, message ordering, and offline sync.',
    scaleHints: 'WebSockets, connection state scaling, partition keys for conversation timelines.',
  },
  {
    id: 'sd_ecommerce',
    title: 'Design a High-Traffic E-Commerce Application',
    prompt: 'Architect catalog search, inventory locking during flash sales, cart durability, order processing, and observability.',
    scaleHints: 'Oversell prevention, cache invalidation on price/stock updates, async order fulfillment.',
  },
];

export async function evaluateSystemDesign({ scenario, design = {} }) {
  const combined = Object.values(design).join('\n').toLowerCase();

  const coveredDomains = [];
  const missingDomains = [];
  for (const dom of DESIGN_DOMAINS) {
    if (dom.terms.some((t) => combined.includes(t))) coveredDomains.push(dom.label);
    else missingDomains.push(dom.label);
  }

  const lenScore = (str) => Math.min(100, Math.round((String(str || '').trim().length / 110) * 100));
  const scores = {
    requirements: Math.max(lenScore(design.requirements), coveredDomains.includes('Requirements gathering') ? 65 : 20),
    tradeoffs: Math.max(lenScore(design.tradeoffs), /trade-off|vs|versus|instead|cost|stale/.test(combined) ? 70 : 25),
    bottlenecks: Math.min(100, Math.round((/bottleneck|hot key|single point|spof|fan-out|lock|contention/.test(combined) ? 75 : 35) + lenScore(design.scalingAndReliability) * 0.25)),
    scalability: Math.round(lenScore(design.cachingAndQueues) * 0.45 + lenScore(design.scalingAndReliability) * 0.55),
    reliability: Math.min(100, Math.round((/retry|fallback|idempoten|dead letter|replica|failover|health/.test(combined) ? 78 : 30) + lenScore(design.authAndObservability) * 0.22)),
  };

  const overallScore = Math.round(
    (Object.values(scores).reduce((a, b) => a + b, 0) / 5 + (coveredDomains.length / DESIGN_DOMAINS.length) * 100) / 2,
  );

  // Follow-up questions grounded directly in the user's missing/thin design choices
  const followUpQuestions = missingDomains.slice(0, 3).map((dom) => {
    return `In your "${scenario.title}" design, how would you explicitly handle ${dom} under 10× peak load?`;
  });
  if (followUpQuestions.length === 0) {
    followUpQuestions.push('If your primary cache cluster failed completely, how would you prevent a thundering-herd outage on the database?');
  }

  let feedbackSummary = `Your architecture covered ${coveredDomains.length} of ${DESIGN_DOMAINS.length} core system design domains. Focus next on: ${missingDomains.slice(0, 3).join(', ') || 'stress-testing edge failure scenarios'}.`;
  let aiSource = 'rubric_analyzer';

  if (isGeminiConfigured()) {
    try {
      const apiKey = process.env.GEMINI_API_KEY.trim();
      const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: `Review this system design response for "${scenario.title}".
Covered: ${coveredDomains.join(', ')}.
Missing: ${missingDomains.join(', ')}.
Design: ${JSON.stringify(design).slice(0, 3500)}
Return strict JSON: { "feedbackSummary": string, "followUpQuestions": [string] } (3 targeted follow-up questions max, no fake praise).`,
              }],
            }],
            generationConfig: { temperature: 0.3, responseMimeType: 'application/json' },
          }),
        },
      );
      if (res.ok) {
        const json = await res.json();
        const parsed = JSON.parse(json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
        if (parsed.feedbackSummary) feedbackSummary = parsed.feedbackSummary;
        if (Array.isArray(parsed.followUpQuestions) && parsed.followUpQuestions.length > 0) {
          followUpQuestions.splice(0, followUpQuestions.length, ...parsed.followUpQuestions.slice(0, 3));
        }
        aiSource = 'gemini';
      }
    } catch { /* retain rubric evaluation */ }
  }

  return {
    scores,
    overallScore,
    coveredDomains,
    missingDomains,
    followUpQuestions,
    feedbackSummary,
    aiSource,
  };
}
