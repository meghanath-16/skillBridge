export const SKILL_KNOWLEDGE = {
  javascript: {
    name: 'JavaScript',
    domain: 'Core Engineering',
    foundation: true,
    whyItMatters:
      'Drives both interactive browser interfaces and Node.js backend services, making mental models around closures and async flow pay dividends everywhere.',
  },
  react: {
    name: 'React',
    domain: 'Frontend',
    foundation: false,
    whyItMatters:
      'Lets you model complex stateful interfaces declaratively so features stay predictable as teams and requirements grow.',
  },
  'html & css': {
    name: 'HTML & CSS',
    domain: 'Frontend',
    foundation: true,
    whyItMatters:
      'Semantic markup and layout fluency govern accessibility, responsiveness, and visual polish regardless of which framework sits on top.',
  },
  'node.js': {
    name: 'Node.js',
    domain: 'Backend',
    foundation: false,
    whyItMatters:
      'Enables fast, event-driven APIs and full-stack continuity when sharing contracts and tooling across client and server.',
  },
  express: {
    name: 'Express',
    domain: 'Backend',
    foundation: false,
    whyItMatters:
      'Teaches core HTTP routing, middleware layering, input validation, and clean error boundaries without heavy framework magic.',
  },
  'rest apis': {
    name: 'REST APIs',
    domain: 'Backend',
    foundation: true,
    whyItMatters:
      'Predictable resource contracts make collaboration between frontend, mobile, and external consumers effortless.',
  },
  mongodb: {
    name: 'MongoDB',
    domain: 'Data',
    foundation: false,
    whyItMatters:
      'Flexible document modeling lets fast-moving apps store evolving schemas cleanly while teaching index and access-pattern discipline.',
  },
  sql: {
    name: 'SQL',
    domain: 'Data',
    foundation: true,
    whyItMatters:
      'The universal language for reliable reporting, relational integrity, cohort analysis, and performance diagnosis across nearly every company.',
  },
  python: {
    name: 'Python',
    domain: 'AI & Data',
    foundation: true,
    whyItMatters:
      'Anchor language for automation, backend services, data pipelines, and virtually every modern ML/AI ecosystem.',
  },
  'data structures': {
    name: 'Data Structures',
    domain: 'Core Engineering',
    foundation: true,
    whyItMatters:
      'Sharpens everyday choices about memory, latency, and algorithmic trade-offs — far beyond whiteboard interviews.',
  },
  git: {
    name: 'Git',
    domain: 'Core Engineering',
    foundation: true,
    whyItMatters:
      'Clear history, safe branching, and calm conflict resolution make you immediately trustworthy on collaborative teams.',
  },
  docker: {
    name: 'Docker',
    domain: 'Infrastructure',
    foundation: false,
    whyItMatters:
      'Eliminates environment drift so local code behaves predictably across CI runners and live production servers.',
  },
  typescript: {
    name: 'TypeScript',
    domain: 'Core Engineering',
    foundation: false,
    whyItMatters:
      'Catches subtle contract mismatches before runtime and turns large codebases into self-documenting collaborations.',
  },
  'system architecture': {
    name: 'System Architecture',
    domain: 'Systems',
    foundation: false,
    whyItMatters:
      'Helps you weigh caching, reliability, and simplicity deliberately before complexity creeps into production.',
  },
  testing: {
    name: 'Testing',
    domain: 'Quality',
    foundation: true,
    whyItMatters:
      'Targeted automated tests give you confidence to refactor boldly instead of fearing regressions before every release.',
  },
  'machine learning': {
    name: 'Machine Learning',
    domain: 'AI & Data',
    foundation: false,
    whyItMatters:
      'Understanding evaluation, bias, and generalization keeps applied AI solutions grounded in reality instead of hype.',
  },
  pytorch: {
    name: 'PyTorch',
    domain: 'AI & Data',
    foundation: false,
    whyItMatters:
      'Industry-standard framework for reading, adapting, and serving modern deep learning models cleanly.',
  },
  deployment: {
    name: 'Deployment',
    domain: 'Infrastructure',
    foundation: false,
    whyItMatters:
      'Shipping real software end-to-end teaches observability, secrets hygiene, and practical reliability.',
  },
  'data modeling': {
    name: 'Data Modeling',
    domain: 'Data',
    foundation: true,
    whyItMatters:
      'Good schemas prevent duplicate records and painful migrations long before datasets become massive.',
  },
  'caching & queues': {
    name: 'Caching & Queues',
    domain: 'Systems',
    foundation: false,
    whyItMatters:
      'Decouples slow work and shields databases from burst traffic cleanly.',
  },
  'evaluation design': {
    name: 'Evaluation Design',
    domain: 'AI & Data',
    foundation: false,
    whyItMatters:
      'Without rigorous offline and online evals, improving AI prompts or models becomes pure guesswork.',
  },
  aws: {
    name: 'AWS / Cloud',
    domain: 'Infrastructure',
    foundation: false,
    whyItMatters:
      'Core cloud fluency lets you run, monitor, and scale applications sustainably in real environments.',
  },
  java: {
    name: 'Java',
    domain: 'Backend',
    foundation: false,
    whyItMatters:
      'Widely trusted for large-scale backend systems where strict typing, concurrency, and long-term stability matter.',
  },
  'c++': {
    name: 'C++',
    domain: 'Systems',
    foundation: false,
    whyItMatters:
      'Reveals how memory, caches, and performance behave right close to the hardware.',
  },
};

export const CAREER_CATALOG = [
  {
    id: 'fullstack_engineer',
    title: 'Full-Stack Software Engineer',
    category: 'Product',
    summary:
      'Own end-to-end product slices — from accessible React interfaces through validated APIs and persistent data models.',
    dayInLife:
      'Sketch an API contract in the morning, implement React state and MongoDB persistence mid-day, then review edge cases and accessibility before shipping.',
    requiredSkills: ['JavaScript', 'React', 'HTML & CSS', 'Node.js', 'Express', 'MongoDB', 'Git', 'Testing'],
    progression: [
      { level: 'Junior', focus: 'Ship scoped features cleanly with mentorship and code reviews.' },
      { level: 'Mid-Level', focus: 'Own complete user journeys across frontend, API, and schema.' },
      { level: 'Senior', focus: 'Lead technical design, mentor peers, and protect reliability.' },
      { level: 'Staff', focus: 'Shape platform architecture and multi-team product leverage.' },
    ],
    trackKey: 'software',
  },
  {
    id: 'ai_engineer',
    title: 'AI / ML Engineer',
    category: 'AI & Data',
    summary:
      'Bridge strong software engineering with model integration, evaluation harnesses, retrieval pipelines, and dependable deployment.',
    dayInLife:
      'Curate evaluation datasets, inspect retrieval failures, wrap inference inside resilient APIs, and measure latency against answer quality.',
    requiredSkills: ['Python', 'Machine Learning', 'SQL', 'Evaluation Design', 'Node.js', 'Docker', 'Git', 'PyTorch'],
    progression: [
      { level: 'Associate', focus: 'Build reproducible notebooks, prompts, and clean eval scripts.' },
      { level: 'Engineer', focus: 'Serve retrieval & model pipelines reliably behind APIs.' },
      { level: 'Senior', focus: 'Optimize cost, latency, drift monitoring, and safety guardrails.' },
      { level: 'Principal', focus: 'Architect organization-wide AI capabilities and standards.' },
    ],
    trackKey: 'ai',
  },
  {
    id: 'backend_engineer',
    title: 'Backend Systems Engineer',
    category: 'Systems',
    summary:
      'Design resilient APIs, clean domain schemas, authentication boundaries, and scalable background workflows.',
    dayInLife:
      'Diagnose a slow database query, tighten request validation, add integration tests around edge failures, and draft an architecture note.',
    requiredSkills: ['Node.js', 'Express', 'REST APIs', 'SQL', 'MongoDB', 'System Architecture', 'Docker', 'Testing'],
    progression: [
      { level: 'Junior', focus: 'Build reliable CRUD endpoints and clear validation rules.' },
      { level: 'Mid-Level', focus: 'Own service boundaries, migrations, and query performance.' },
      { level: 'Senior', focus: 'Design fault-tolerant distributed workflows and observability.' },
      { level: 'Staff', focus: 'Guide long-term scaling, resilience, and cross-service contracts.' },
    ],
    trackKey: 'software',
  },
  {
    id: 'frontend_engineer',
    title: 'Frontend Engineer',
    category: 'Product',
    summary:
      'Craft fast, responsive, accessible interfaces with disciplined design systems and thoughtful interaction details.',
    dayInLife:
      'Turn design direction into reusable accessible components, tune interaction smoothness, refine responsive layouts, and verify keyboard navigation.',
    requiredSkills: ['JavaScript', 'React', 'HTML & CSS', 'TypeScript', 'Testing', 'Git'],
    progression: [
      { level: 'Junior', focus: 'Implement clean, responsive components matching design tokens.' },
      { level: 'Mid-Level', focus: 'Architect complex state flows, forms, and API resilience.' },
      { level: 'Senior', focus: 'Lead design systems, web performance, and accessibility standards.' },
      { level: 'Staff', focus: 'Define client architecture and product craft across teams.' },
    ],
    trackKey: 'software',
  },
  {
    id: 'data_engineer',
    title: 'Data Engineer',
    category: 'AI & Data',
    summary:
      'Build trustworthy data pipelines, well-modeled warehouses, and automated quality invariants teams rely on daily.',
    dayInLife:
      'Model clean event schemas, investigate a timestamp drift alert, optimize transformation SQL, and document data contracts with analysts.',
    requiredSkills: ['SQL', 'Python', 'Data Modeling', 'Data Structures', 'Docker', 'Testing', 'Git'],
    progression: [
      { level: 'Associate', focus: 'Write clean SQL transformations and data hygiene checks.' },
      { level: 'Engineer', focus: 'Own orchestrated pipelines and reliable dimensional tables.' },
      { level: 'Senior', focus: 'Architect streaming/batch platforms with strict SLAs.' },
      { level: 'Staff', focus: 'Set governance, modeling standards, and cost strategy.' },
    ],
    trackKey: 'ai',
  },
];

export const LEARNING_MODULES = [
  {
    id: 'rest-api-foundations',
    title: 'Building Predictable Express APIs',
    destinationLabel: 'Backend Engineering',
    estimatedMinutes: 45,
    objective:
      'Design and implement a clean, validated REST API boundary that separates HTTP routing, input validation, business logic, and error handling.',
    topics: [
      {
        id: 't1',
        title: 'Route-Controller-Service separation',
        summary:
          'Keep Express routes thin so request parsing, business decisions, and Mongoose queries stay independently readable and testable.',
        note: 'When a route file exceeds ~120 lines of mixed validation and database calls, extract a focused service module.',
      },
      {
        id: 't2',
        title: 'Validating untrusted payloads before persistence',
        summary:
          'Treat every incoming request body as potentially malformed. Return structured 400 responses pointing straight to the field needing attention.',
        note: 'Consistent error shapes ({ error, fields }) keep frontend form feedback honest and effortless.',
      },
      {
        id: 't3',
        title: 'Graceful failure boundaries & HTTP status honesty',
        summary:
          'Use 400 for validation issues, 404 for missing records, 503 when MongoDB is unreachable — never hide database failures behind a fake 200 OK.',
        note: 'Clear status codes turn debugging from guesswork into a 30-second scan.',
      },
    ],
    exercises: [
      {
        id: 'e1',
        title: 'Add a strict email + role validator to POST /api/onboarding',
        detail: 'Reject malformed emails and unknown proficiency enums before touching Mongoose.',
        minutes: 15,
      },
      {
        id: 'e2',
        title: 'Write one clean 503 handler for disconnected MongoDB',
        detail: 'Simulate a missing URI and confirm the frontend receives a helpful, actionable message.',
        minutes: 12,
      },
      {
        id: 'e3',
        title: 'Sketch a resource contract note for your next project endpoint',
        detail: 'List request shape, success response, and two realistic error cases in plain Markdown.',
        minutes: 15,
      },
    ],
    resources: [
      {
        title: 'Express Routing & Middleware Guide',
        source: 'expressjs.com',
        url: 'https://expressjs.com/en/guide/routing.html',
        note: 'Official reference on middleware order and router modularity.',
      },
      {
        title: 'MDN HTTP Status Codes Reference',
        source: 'developer.mozilla.org',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status',
        note: 'Crisp definitions for choosing honest semantic status codes.',
      },
      {
        title: 'Mongoose Schema Validation Docs',
        source: 'mongoosejs.com',
        url: 'https://mongoosejs.com/docs/validation.html',
        note: 'How built-in validators complement request-layer validation.',
      },
    ],
    criteria: [
      'Every write endpoint validates required fields, types, and enum values before querying the database.',
      'Database connection failures return a clear 503 without leaking stack traces to clients.',
      'Routes delegate domain rules to reusable, pure JavaScript helper functions.',
    ],
  },
  {
    id: 'react-state-architecture',
    title: 'Calm React State & Accessible Interfaces',
    destinationLabel: 'Frontend Engineering',
    estimatedMinutes: 40,
    objective:
      'Structure multi-step React experiences with predictable state ownership, resilient API states, and effortless keyboard accessibility.',
    topics: [
      {
        id: 'rt1',
        title: 'Colocating state vs lifting shared state',
        summary:
          'Keep ephemeral UI toggles local and lift only what multiple siblings or routes genuinely need to share.',
        note: 'Derive counts, labels, and summaries during render instead of synchronizing redundant state copies.',
      },
      {
        id: 'rt2',
        title: 'Designing honest loading, empty, and error states',
        summary:
          'Every real screen lives through four states: loading, empty, populated, and failed. Design all four deliberately.',
        note: 'Thoughtful empty states invite action without blaming the user.',
      },
      {
        id: 'rt3',
        title: 'Keyboard traversal & semantic landmarks',
        summary:
          'Pair buttons, aria-pressed states, clear focus outlines, and Escape-key dismissal so navigation feels effortless without a mouse.',
        note: 'Accessibility improves clarity for every user, not just assistive devices.',
      },
    ],
    exercises: [
      {
        id: 're1',
        title: 'Refactor a form to preserve drafts in localStorage',
        detail: 'Verify back/forward navigation and hard reloads retain every user input cleanly.',
        minutes: 15,
      },
      {
        id: 're2',
        title: 'Walk an entire page using only Tab, Enter, Space, and Escape',
        detail: 'Fix any missing focus ring or unreachable interactive control.',
        minutes: 10,
      },
    ],
    resources: [
      {
        title: 'React Docs — Choosing the State Structure',
        source: 'react.dev',
        url: 'https://react.dev/learn/choosing-the-state-structure',
        note: 'Clear mental models for avoiding redundant and contradictory state.',
      },
      {
        title: 'WAI-ARIA Authoring Practices Guide',
        source: 'w3.org',
        url: 'https://www.w3.org/WAI/ARIA/apg/',
        note: 'Authoritative keyboard patterns for tabs, dialogs, and radiogroups.',
      },
    ],
    criteria: [
      'No derived value is duplicated inside unnecessary useState hooks.',
      'Interactive controls expose visible focus rings and clear semantic roles.',
      'Network errors surface actionable recovery controls without losing form input.',
    ],
  },
];

export const ASSESSMENT_SUITE = {
  id: 'fullstack_calibration_01',
  title: 'Engineering Reasoning Check',
  subtitle: 'Four distinct formats — MCQ, conceptual writing, debugging, and a coding challenge.',
  estimatedMinutes: 15,
  questions: [
    {
      id: 'q_mcq',
      indexLabel: '01',
      type: 'mcq',
      skill: 'REST APIs',
      prompt: 'An Express endpoint receives an invalid email format during signup before touching MongoDB. Which HTTP status code is most accurate?',
      options: [
        { id: 'a', label: '200 OK with { error: true } in the JSON body.' },
        { id: 'b', label: '400 Bad Request with clear field-level validation feedback.' },
        { id: 'c', label: '500 Internal Server Error.' },
      ],
      correctOptionId: 'b',
      explanation:
        '400 Bad Request communicates a client payload validation issue cleanly so the UI can highlight the exact field without triggering server error alerts.',
    },
    {
      id: 'q_conceptual',
      indexLabel: '02',
      type: 'conceptual',
      skill: 'Data Modeling',
      prompt: 'In your own words, when would you embed a sub-document inside a MongoDB record versus storing it in a separate collection?',
      rubricHints: ['read together', 'bounded / small growth', 'independent updates or queries', 'unbounded arrays'],
      sampleAnswer:
        'Embed when data is small, bounded, and almost always read with its parent (like profile settings or address). Use a separate collection when items grow unboundedly (like thousands of log entries) or need independent querying across parents.',
      explanation:
        'Strong answers mention access patterns (read together), growth bounds (avoiding unbounded document size), and whether items are queried independently.',
    },
    {
      id: 'q_debug',
      indexLabel: '03',
      type: 'debugging',
      skill: 'JavaScript',
      prompt: 'Spot the subtle async bug in this Express handler snippet.',
      codeSnippet: `1  app.get('/api/profile/:id', async (req, res) => {
2    const profile = OnboardingProfile.findById(req.params.id);
3    if (!profile) {
4      return res.status(404).json({ error: 'Not found' });
5    }
6    res.json({ profile });
7  });`,
      options: [
        { id: 'a', label: 'Line 1 should not use async on Express handlers.' },
        { id: 'b', label: 'Line 2 is missing await — profile is a Mongoose Query object (always truthy), so 404 never triggers.' },
        { id: 'c', label: 'Line 6 should wrap profile inside res.sendString().' },
      ],
      correctOptionId: 'b',
      explanation:
        'Without await, OnboardingProfile.findById(...) returns a pending Query/Thenable rather than the resolved document or null, causing JSON serialization failures and skipping the 404 branch.',
    },
    {
      id: 'q_coding',
      indexLabel: '04',
      type: 'coding',
      skill: 'JavaScript',
      prompt: 'Implement uniqueSkills(list) so it trims whitespace, drops empty strings, removes case-insensitive duplicates, and preserves first-seen casing.',
      starterCode: `function uniqueSkills(list) {
  // Example: [' React ', 'python', 'react', '']
  // Expected: ['React', 'python']
  
}`,
      explanation:
        'Tracking lowercase keys inside a Set preserves original display casing while ensuring case-insensitive uniqueness in O(n) time.',
    },
  ],
};

export function gradeAssessment(assessment, answers = {}) {
  let correctCount = 0;
  const breakdownByType = {
    mcq: { correct: 0, total: 0 },
    conceptual: { correct: 0, total: 0 },
    debugging: { correct: 0, total: 0 },
    coding: { correct: 0, total: 0 },
  };
  const results = [];

  for (const q of assessment.questions) {
    breakdownByType[q.type].total += 1;
    const raw = answers[q.id];
    let correct = false;
    let feedback = q.explanation;

    if (q.type === 'mcq' || q.type === 'debugging') {
      correct = raw === q.correctOptionId;
      feedback = correct
        ? `Spot on. ${q.explanation}`
        : `Worth revisiting. ${q.explanation}`;
    } else if (q.type === 'conceptual') {
      const text = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
      const hasDepth =
        text.length >= 35 &&
        ['embed', 'separate', 'collection', 'query', 'grow', 'bound', 'together', 'parent', 'read'].filter((k) =>
          text.includes(k),
        ).length >= 2;
      correct = hasDepth;
      feedback = correct
        ? `Thoughtful reasoning — you captured the key access-pattern trade-offs. Reference: ${q.sampleAnswer}`
        : `Good start — strengthen by explaining read patterns and unbounded growth. Reference: ${q.sampleAnswer}`;
    } else if (q.type === 'coding') {
      const code = typeof raw === 'string' ? raw : '';
      const checksOut =
        code.includes('Set') ||
        (code.includes('toLowerCase') && (code.includes('trim') || code.includes('filter')));
      correct = code.trim().length > 35 && checksOut;
      feedback = correct
        ? `Clean approach — handles normalization and case-insensitive uniqueness cleanly. ${q.explanation}`
        : `Tip: normalize each item with .trim(), skip empty strings, and track .toLowerCase() inside a Set to preserve original casing.`;
    }

    if (correct) {
      correctCount += 1;
      breakdownByType[q.type].correct += 1;
    }

    results.push({
      questionId: q.id,
      type: q.type,
      correct,
      feedback,
    });
  }

  const total = assessment.questions.length;
  return {
    assessmentId: assessment.id,
    title: assessment.title,
    score: correctCount,
    total,
    percent: Math.round((correctCount / total) * 100),
    breakdownByType,
    results,
  };
}

const JD_KEYWORDS = [
  { key: 'javascript', label: 'JavaScript', aliases: ['javascript', 'es6', 'js '] },
  { key: 'typescript', label: 'TypeScript', aliases: ['typescript', 'ts '] },
  { key: 'react', label: 'React', aliases: ['react', 'next.js', 'nextjs'] },
  { key: 'html & css', label: 'HTML & CSS', aliases: ['html', 'css', 'tailwind', 'responsive'] },
  { key: 'node.js', label: 'Node.js', aliases: ['node.js', 'nodejs', 'node '] },
  { key: 'express', label: 'Express', aliases: ['express'] },
  { key: 'rest apis', label: 'REST APIs', aliases: ['rest api', 'restful', 'api design', 'apis'] },
  { key: 'mongodb', label: 'MongoDB', aliases: ['mongodb', 'mongoose', 'nosql'] },
  { key: 'sql', label: 'SQL', aliases: ['sql', 'postgres', 'postgresql', 'mysql'] },
  { key: 'python', label: 'Python', aliases: ['python', 'fastapi', 'django', 'flask'] },
  { key: 'machine learning', label: 'Machine Learning', aliases: ['machine learning', 'ml ', 'llm', 'ai '] },
  { key: 'pytorch', label: 'PyTorch', aliases: ['pytorch', 'tensorflow'] },
  { key: 'docker', label: 'Docker', aliases: ['docker', 'container', 'kubernetes'] },
  { key: 'aws', label: 'AWS / Cloud', aliases: ['aws', 'cloud', 'gcp', 'azure'] },
  { key: 'git', label: 'Git', aliases: ['git', 'github', 'version control'] },
  { key: 'testing', label: 'Testing', aliases: ['testing', 'jest', 'vitest', 'cypress', 'unit test'] },
  { key: 'system architecture', label: 'System Architecture', aliases: ['system design', 'architecture', 'scalab', 'distributed'] },
  { key: 'data structures', label: 'Data Structures', aliases: ['data structures', 'algorithms'] },
  { key: 'java', label: 'Java', aliases: ['java ', 'spring'] },
  { key: 'c++', label: 'C++', aliases: ['c++'] },
];

export function analyzeJobDescription({ text = '', roleTitle = '', company = '' }, userSkills = []) {
  const normalized = ` ${text.toLowerCase()} `;
  const userMap = new Map(
    (userSkills || []).map((s) => [s.name.toLowerCase(), s]),
  );

  const detected = JD_KEYWORDS.filter((item) =>
    item.aliases.some((alias) => normalized.includes(alias)),
  );

  const strongMatches = [];
  const partialMatches = [];
  const missingSkills = [];

  for (const item of detected) {
    const owned = userMap.get(item.label.toLowerCase()) || userMap.get(item.key);
    const meta = SKILL_KNOWLEDGE[item.key];
    if (owned && ['proficient', 'advanced'].includes(owned.proficiency)) {
      strongMatches.push({
        name: item.label,
        userLevel: owned.proficiency,
      });
    } else if (owned) {
      partialMatches.push({
        name: item.label,
        userLevel: owned.proficiency,
        note: `Build deeper applied proof to stand out for ${item.label}.`,
      });
    } else {
      missingSkills.push({
        name: item.label,
        priority: meta?.foundation ? 'High foundation' : 'Role-specific',
        rationale:
          meta?.whyItMatters ||
          'Listed explicitly in the description — adding one focused artifact helps close this gap.',
      });
    }
  }

  // Extract concise requirement sentences
  const sentences = text
    .split(/[\n.•;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 24 && s.length <= 160);
  const importantRequirements = sentences
    .filter((s) => /experience|build|design|collaborat|strong|familiar|proficient|ship|own|test/i.test(s))
    .slice(0, 5);

  const recommendations = [];
  if (missingSkills.length > 0) {
    recommendations.push({
      title: `Close ${missingSkills[0].name} first`,
      detail: missingSkills[0].rationale,
      actionPath: '/learn',
    });
  }
  if (partialMatches.length > 0) {
    recommendations.push({
      title: `Deepen ${partialMatches[0].name} with a calibration check`,
      detail: `Moving ${partialMatches[0].name} from ${partialMatches[0].userLevel} to proficient strengthens your core overlap immediately.`,
      actionPath: '/assess',
    });
  }
  recommendations.push({
    title: 'Align one portfolio project to this description',
    detail: 'Highlight trade-offs, testing habits, and technologies that already overlap in your Profile.',
    actionPath: '/profile',
  });

  return {
    roleTitle: roleTitle.trim() || 'Target Role',
    company: company.trim(),
    descriptionSnippet: text.trim().slice(0, 260),
    strongMatches,
    partialMatches,
    missingSkills,
    importantRequirements,
    recommendations,
    detectedCount: detected.length,
  };
}

export function buildSkillAnalysis(profile, journey) {
  const userSkills = profile?.skills || [];
  const userMap = new Map(userSkills.map((s) => [s.name.toLowerCase(), s]));

  const strengths = [];
  const developing = [];
  const opportunities = [];
  const missingFoundations = [];

  for (const s of userSkills) {
    const info = SKILL_KNOWLEDGE[s.name.toLowerCase()] || {
      domain: 'Technical',
      whyItMatters: 'Part of your active engineering toolkit — continue sharpening through real builds.',
    };
    const row = {
      name: s.name,
      proficiency: s.proficiency,
      domain: info.domain,
      whyItMatters: info.whyItMatters,
      currentScore: { familiar: 1, working: 2, proficient: 3, advanced: 4 }[s.proficiency] || 2,
      targetScore: 3,
    };
    if (s.proficiency === 'proficient' || s.proficiency === 'advanced') {
      strengths.push(row);
    } else {
      developing.push(row);
    }
  }

  const requiredSet = new Set();
  for (const dest of journey?.destinations || []) {
    for (const r of dest.requiredSkills || []) {
      requiredSet.add(r);
    }
  }

  for (const req of requiredSet) {
    if (userMap.has(req.toLowerCase())) continue;
    const info = SKILL_KNOWLEDGE[req.toLowerCase()] || {
      domain: 'Target Role',
      foundation: false,
      whyItMatters: 'Appears across upcoming milestones on your personal career journey.',
    };
    const entry = {
      name: req,
      proficiency: 'unrecorded',
      domain: info.domain,
      whyItMatters: info.whyItMatters,
      currentScore: 0,
      targetScore: 3,
    };
    if (info.foundation) {
      missingFoundations.push(entry);
    } else {
      opportunities.push(entry);
    }
  }

  return { strengths, developing, opportunities, missingFoundations };
}
