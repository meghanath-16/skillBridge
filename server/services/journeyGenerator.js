const PROFICIENCY_SCORE = {
  familiar: 1,
  working: 2,
  proficient: 3,
  advanced: 4,
};

const SCORE_TO_LEVEL = {
  1: 'Familiar',
  2: 'Working',
  3: 'Proficient',
  4: 'Advanced',
};

function cap(level) {
  if (!level) return 'Familiar';
  return level.charAt(0).toUpperCase() + level.slice(1);
}

function buildBlueprints(isAiTrack) {
  if (isAiTrack) {
    return [
      {
        id: 'foundations',
        order: 1,
        title: 'Foundations',
        shortLabel: 'Foundations',
        visualKey: 'foundations',
        tagline: 'Programming clarity, Git habits, and clean debugging.',
        description:
          'Establish rock-solid Python thinking, version control discipline, and reproducible environments before layering on model work.',
        requiredSkills: ['Python', 'Git', 'Data Structures'],
        milestones: [
          {
            id: 'f_1',
            title: 'Audit Python fluency & data structures',
            description: 'Work through clean comprehensions, generators, and typed data handling.',
            kind: 'practice',
            estimatedMinutes: 40,
            skillFocus: 'Python',
          },
          {
            id: 'f_2',
            title: 'Set up reproducible virtual environments & Git workflow',
            description: 'Structure branches, readable commits, and pinned dependencies cleanly.',
            kind: 'project',
            estimatedMinutes: 30,
            skillFocus: 'Git',
          },
        ],
        assessment: {
          title: 'Foundations Calibration Check',
          description: 'Confirm core Python problem-solving and code hygiene without guesswork.',
        },
      },
      {
        id: 'frontend_engineering',
        order: 2,
        title: 'Frontend Engineering',
        shortLabel: 'Frontend',
        visualKey: 'frontend',
        tagline: 'Build calm interfaces for testing and inspecting AI workflows.',
        description:
          'Modern AI engineers ship usable evaluation UIs and streaming interfaces so people can actually inspect model outputs.',
        requiredSkills: ['JavaScript', 'React', 'HTML & CSS'],
        milestones: [
          {
            id: 'fe_1',
            title: 'Interactive prompt & response inspection interface',
            description: 'Compose a clean React view rendering structured outputs and loading states.',
            kind: 'project',
            estimatedMinutes: 45,
            skillFocus: 'React',
          },
          {
            id: 'fe_2',
            title: 'Handle async streaming & honest error states',
            description: 'Gracefully surface retries, latency, and empty states without UI clutter.',
            kind: 'lesson',
            estimatedMinutes: 35,
            skillFocus: 'JavaScript',
          },
        ],
        assessment: {
          title: 'Interface & State Check',
          description: 'Review component composition, accessibility, and async data flows.',
        },
      },
      {
        id: 'backend_engineering',
        order: 3,
        title: 'Backend Engineering',
        shortLabel: 'Backend',
        visualKey: 'backend',
        tagline: 'Expose reliable inference APIs and structured pipelines.',
        description:
          'Move notebooks into clean APIs with validation, rate control, logging, and predictable JSON contracts.',
        requiredSkills: ['Node.js', 'Express', 'Python'],
        milestones: [
          {
            id: 'be_1',
            title: 'Build a validated model-serving API endpoint',
            description: 'Separate request validation, prompt orchestration, and response shaping.',
            kind: 'project',
            estimatedMinutes: 45,
            skillFocus: 'Node.js',
          },
          {
            id: 'be_2',
            title: 'Design resilient timeout and fallback handling',
            description: 'Keep downstream endpoints graceful when external providers stall.',
            kind: 'practice',
            estimatedMinutes: 35,
            skillFocus: 'Express',
          },
        ],
        assessment: {
          title: 'API Architecture Calibration',
          description: 'Evaluate input validation, error boundaries, and clean service layering.',
        },
      },
      {
        id: 'database_engineering',
        order: 4,
        title: 'Database Engineering',
        shortLabel: 'Databases',
        visualKey: 'database',
        tagline: 'Store documents, embeddings, and evaluation traces reliably.',
        description:
          'Learn relational and document modeling alongside retrieval schemas that keep context fast and grounded.',
        requiredSkills: ['SQL', 'MongoDB', 'Data Modeling'],
        milestones: [
          {
            id: 'db_1',
            title: 'Model user feedback & evaluation logs',
            description: 'Design schemas that let you trace exactly why an output improved or regressed.',
            kind: 'lesson',
            estimatedMinutes: 40,
            skillFocus: 'MongoDB',
          },
          {
            id: 'db_2',
            title: 'Write grounded analytical retrieval queries',
            description: 'Combine indexing habits and aggregation pipelines cleanly.',
            kind: 'practice',
            estimatedMinutes: 40,
            skillFocus: 'SQL',
          },
        ],
        assessment: {
          title: 'Data Layer Review',
          description: 'Check indexing trade-offs, grain clarity, and schema evolution.',
        },
      },
      {
        id: 'system_design',
        order: 5,
        title: 'System Design',
        shortLabel: 'System Design',
        visualKey: 'systems',
        tagline: 'Evaluate quality, latency, and cost trade-offs honestly.',
        description:
          'Design complete retrieval and evaluation architectures that balance accuracy, safety, and maintainability.',
        requiredSkills: ['Machine Learning', 'Evaluation Design', 'System Architecture'],
        milestones: [
          {
            id: 'sd_1',
            title: 'Draft a retrieval & eval architecture brief',
            description: 'Document latency budgets, offline datasets, and guardrail metrics.',
            kind: 'reading',
            estimatedMinutes: 45,
            skillFocus: 'Machine Learning',
          },
          {
            id: 'sd_2',
            title: 'Run a failure-mode analysis exercise',
            description: 'Identify hallucinations, drift signals, and graceful human fallbacks.',
            kind: 'practice',
            estimatedMinutes: 40,
            skillFocus: 'Evaluation Design',
          },
        ],
        assessment: {
          title: 'Architecture Trade-Off Debrief',
          description: 'Defend one realistic end-to-end design under cost and reliability constraints.',
        },
      },
      {
        id: 'production_projects',
        order: 6,
        title: 'Production Projects',
        shortLabel: 'Projects',
        visualKey: 'projects',
        tagline: 'Ship durable applied work people can actually use.',
        description:
          'Combine interface, API, persistence, and evaluation into one documented portfolio piece.',
        requiredSkills: ['PyTorch', 'Docker', 'Deployment'],
        milestones: [
          {
            id: 'pp_1',
            title: 'Containerize and deploy your flagship AI build',
            description: 'Package environment config, health checks, and clean observability.',
            kind: 'project',
            estimatedMinutes: 60,
            skillFocus: 'Docker',
          },
          {
            id: 'pp_2',
            title: 'Publish an engineering case study write-up',
            description: 'Explain your architecture decisions, trade-offs, and measured iterations.',
            kind: 'reading',
            estimatedMinutes: 40,
            skillFocus: 'PyTorch',
          },
        ],
        assessment: {
          title: 'Production Readiness Walkthrough',
          description: 'Verify reliability, documentation quality, and reproducible setup.',
        },
      },
      {
        id: 'career_ready',
        order: 7,
        title: 'Career Ready',
        shortLabel: 'Career Ready',
        visualKey: 'ready',
        tagline: 'Articulate real engineering judgment with quiet confidence.',
        description:
          'Synthesize your project proofs, architectural decisions, and target role narratives for high-signal conversations.',
        requiredSkills: ['Technical Storytelling', 'Interview Reasoning'],
        milestones: [
          {
            id: 'cr_1',
            title: 'Prepare concise walkthroughs of two flagship builds',
            description: 'Practice explaining context, constraints, decisions, and lessons learned.',
            kind: 'practice',
            estimatedMinutes: 35,
            skillFocus: 'Technical Storytelling',
          },
          {
            id: 'cr_2',
            title: 'Assemble your final growth brief & target list',
            description: 'Match your demonstrated strengths against roles worth pursuing first.',
            kind: 'reading',
            estimatedMinutes: 30,
            skillFocus: 'Interview Reasoning',
          },
        ],
        assessment: {
          title: 'Final Readiness Reflection',
          description: 'Honest review confirming what is solid and where you continue growing on the job.',
        },
      },
    ];
  }

  return [
    {
      id: 'foundations',
      order: 1,
      title: 'Foundations',
      shortLabel: 'Foundations',
      visualKey: 'foundations',
      tagline: 'Core syntax, data structures, and clean engineering habits.',
      description:
        'Build fluent problem-solving, version control discipline, and debugging instincts that hold steady across every framework ahead.',
      requiredSkills: ['JavaScript', 'Git', 'Data Structures'],
      milestones: [
        {
          id: 'f_1',
          title: 'Sharpen core JavaScript & asynchronous reasoning',
          description: 'Practice closures, array transforms, promises, and error handling until intuitive.',
          kind: 'practice',
          estimatedMinutes: 35,
          skillFocus: 'JavaScript',
        },
        {
          id: 'f_2',
          title: 'Establish disciplined Git & debugging workflows',
          description: 'Write focused commits, read stack traces calmly, and isolate bugs systematically.',
          kind: 'lesson',
          estimatedMinutes: 30,
          skillFocus: 'Git',
        },
      ],
      assessment: {
        title: 'Foundations Calibration Check',
        description: 'Separate solid core fluency from concepts worth revisiting.',
      },
    },
    {
      id: 'frontend_engineering',
      order: 2,
      title: 'Frontend Engineering',
      shortLabel: 'Frontend',
      visualKey: 'frontend',
      tagline: 'Accessible interfaces, component architecture, and state clarity.',
      description:
        'Move beyond copying snippets toward designing composable, responsive, keyboard-friendly user interfaces.',
      requiredSkills: ['React', 'HTML & CSS', 'JavaScript'],
      milestones: [
        {
          id: 'fe_1',
          title: 'Design reusable components with clean state ownership',
          description: 'Build a multi-view feature separating presentation, state, and API seams.',
          kind: 'project',
          estimatedMinutes: 45,
          skillFocus: 'React',
        },
        {
          id: 'fe_2',
          title: 'Verify responsive layout, semantics, and keyboard flow',
          description: 'Audit focus order, contrast, and graceful loading/empty states.',
          kind: 'practice',
          estimatedMinutes: 35,
          skillFocus: 'HTML & CSS',
        },
      ],
      assessment: {
        title: 'Frontend Architecture Review',
        description: 'Check state modeling, accessibility habits, and responsive craft.',
      },
    },
    {
      id: 'backend_engineering',
      order: 3,
      title: 'Backend Engineering',
      shortLabel: 'Backend',
      visualKey: 'backend',
      tagline: 'Resilient APIs, validation, authentication, and service structure.',
      description:
        'Design predictable server boundaries that validate untrusted input cleanly and handle failure gracefully.',
      requiredSkills: ['Node.js', 'Express', 'REST APIs'],
      milestones: [
        {
          id: 'be_1',
          title: 'Architect a layered Express API with strict validation',
          description: 'Separate routes, validation schemas, business logic, and error middleware.',
          kind: 'project',
          estimatedMinutes: 45,
          skillFocus: 'Express',
        },
        {
          id: 'be_2',
          title: 'Implement auth flows and secure session boundaries',
          description: 'Protect private endpoints and sanitize payloads consistently.',
          kind: 'lesson',
          estimatedMinutes: 40,
          skillFocus: 'Node.js',
        },
      ],
      assessment: {
        title: 'Backend Calibration Check',
        description: 'Evaluate API contract clarity, error handling, and security fundamentals.',
      },
    },
    {
      id: 'database_engineering',
      order: 4,
      title: 'Database Engineering',
      shortLabel: 'Databases',
      visualKey: 'database',
      tagline: 'Thoughtful schemas, indexing intuition, and query reliability.',
      description:
        'Understand relational and document modeling trade-offs so data stays accurate and fast as usage grows.',
      requiredSkills: ['MongoDB', 'SQL', 'Data Modeling'],
      milestones: [
        {
          id: 'db_1',
          title: 'Model real domain relationships & schema constraints',
          description: 'Choose cleanly between embedded documents, references, and normalized tables.',
          kind: 'lesson',
          estimatedMinutes: 40,
          skillFocus: 'MongoDB',
        },
        {
          id: 'db_2',
          title: 'Optimize slow queries with purposeful indexing',
          description: 'Inspect query plans and verify join/aggregation grain correctness.',
          kind: 'practice',
          estimatedMinutes: 40,
          skillFocus: 'SQL',
        },
      ],
      assessment: {
        title: 'Data Modeling Check',
        description: 'Confirm schema trade-offs, integrity rules, and query efficiency.',
      },
    },
    {
      id: 'system_design',
      order: 5,
      title: 'System Design',
      shortLabel: 'System Design',
      visualKey: 'systems',
      tagline: 'Caching, queues, reliability, and clear architectural trade-offs.',
      description:
        'Connect frontend, services, and data stores into calm architectures that explain why each choice exists.',
      requiredSkills: ['System Architecture', 'Caching & Queues', 'Docker'],
      milestones: [
        {
          id: 'sd_1',
          title: 'Write a one-page architecture brief for a real product',
          description: 'Trace data flow, failure points, bottlenecks, and pragmatic trade-offs.',
          kind: 'reading',
          estimatedMinutes: 45,
          skillFocus: 'System Architecture',
        },
        {
          id: 'sd_2',
          title: 'Design caching & background job boundaries',
          description: 'Decide honestly when simplicity wins over premature distribution.',
          kind: 'practice',
          estimatedMinutes: 40,
          skillFocus: 'Caching & Queues',
        },
      ],
      assessment: {
        title: 'System Trade-Off Debrief',
        description: 'Walk through one scalable architecture from first principles.',
      },
    },
    {
      id: 'production_projects',
      order: 6,
      title: 'Production Projects',
      shortLabel: 'Projects',
      visualKey: 'projects',
      tagline: 'Deploy end-to-end work with documentation and real rigor.',
      description:
        'Turn theory into deployed software complete with tests, environment separation, and clear engineering notes.',
      requiredSkills: ['Docker', 'Testing', 'Deployment'],
      milestones: [
        {
          id: 'pp_1',
          title: 'Ship a full-stack application to a live environment',
          description: 'Configure environment variables, CI build checks, and clean health monitoring.',
          kind: 'project',
          estimatedMinutes: 60,
          skillFocus: 'Deployment',
        },
        {
          id: 'pp_2',
          title: 'Add integration tests & write a case study README',
          description: 'Prove core paths hold and summarize what you would improve next.',
          kind: 'reading',
          estimatedMinutes: 40,
          skillFocus: 'Testing',
        },
      ],
      assessment: {
        title: 'Production Quality Walkthrough',
        description: 'Verify reliability, clarity, and real user readiness.',
      },
    },
    {
      id: 'career_ready',
      order: 7,
      title: 'Career Ready',
      shortLabel: 'Career Ready',
      visualKey: 'ready',
      tagline: 'Clear storytelling, problem-solving calm, and confident next steps.',
      description:
        'Carry documented engineering proof into interviews, internal role transitions, and collaborative teams.',
      requiredSkills: ['Technical Storytelling', 'Interview Reasoning'],
      milestones: [
        {
          id: 'cr_1',
          title: 'Rehearse structured walkthroughs of two real builds',
          description: 'Frame problem, constraints, trade-offs, and concrete outcome cleanly.',
          kind: 'practice',
          estimatedMinutes: 35,
          skillFocus: 'Technical Storytelling',
        },
        {
          id: 'cr_2',
          title: 'Compile your personal growth brief for applications',
          description: 'Distill verified milestones and strengths into a clear narrative.',
          kind: 'reading',
          estimatedMinutes: 30,
          skillFocus: 'Interview Reasoning',
        },
      ],
      assessment: {
        title: 'Career Readiness Reflection',
        description: 'Confirm where you feel genuinely prepared and what to sharpen on the job.',
      },
    },
  ];
}

function getPreCompletedDestinationCount(stage) {
  switch (stage) {
    case 'I already have professional experience.':
      return 3;
    case 'I can build applications independently.':
      return 2;
    case "I've built some projects.":
      return 1;
    default:
      return 0;
  }
}

export function generateCareerJourney(profile) {
  const isAiTrack =
    profile.goal === 'Becoming an AI engineer.' ||
    (profile.idealFuture?.targetRoles || []).some((r) =>
      r.toLowerCase().includes('ai') || r.toLowerCase().includes('ml'),
    );

  const targetCareer =
    profile.startingProfile?.horizonLabel ||
    profile.idealFuture?.targetRoles?.[0] ||
    (isAiTrack ? 'AI Engineer' : 'Software Engineer');

  const preCompleted = getPreCompletedDestinationCount(profile.journeyStage);
  const blueprints = buildBlueprints(isAiTrack);
  const now = new Date();

  const destinations = blueprints.map((bp, idx) => {
    const isCompleted = idx < preCompleted;
    const isCurrent = idx === preCompleted;

    const milestones = bp.milestones.map((m, mIdx) => ({
      ...m,
      status: isCompleted
        ? 'completed'
        : isCurrent && mIdx === 0
          ? 'current'
          : 'upcoming',
      completedAt: isCompleted ? now : null,
    }));

    return {
      ...bp,
      status: isCompleted ? 'completed' : isCurrent ? 'current' : 'upcoming',
      milestones,
      assessment: {
        ...bp.assessment,
        status: isCompleted ? 'completed' : 'not_started',
        outcome: isCompleted ? 'Credited from starting profile' : '',
        completedAt: isCompleted ? now : null,
      },
    };
  });

  // Honest baseline growth events derived ONLY from the user's real entered skills
  const growthHistory = (profile.skills || []).slice(0, 6).map((skill, idx) => {
    const score = PROFICIENCY_SCORE[skill.proficiency] || 2;
    return {
      id: `gr_init_${idx}`,
      date: now,
      skillName: skill.name,
      fromLevel: 'Baseline',
      toLevel: cap(skill.proficiency),
      numericScore: score,
      reason: 'Recorded during onboarding survey',
    };
  });

  const achievements = [
    {
      id: `ach_init_${now.getTime()}`,
      date: now,
      kind: 'atlas',
      title: 'Personal career atlas initialized',
      detail: `Mapped ${targetCareer} across 7 destinations based on your real background.`,
    },
  ];

  if (preCompleted > 0) {
    achievements.unshift({
      id: `ach_credit_${now.getTime()}`,
      date: now,
      kind: 'destination',
      title: `${preCompleted} starting ${preCompleted === 1 ? 'destination' : 'destinations'} credited`,
      detail: `Reflects "${profile.journeyStage}" so you begin directly at your true frontier.`,
    });
  }

  return {
    clientId: profile.clientId,
    targetCareer,
    trackKey: isAiTrack ? 'ai' : 'software',
    destinations,
    growthHistory,
    achievements,
    lastUnlockedDestinationId: null,
  };
}

export function recalculateJourneyStatuses(destinations) {
  let activeAssigned = false;

  return destinations.map((dest) => {
    const allMilestonesDone =
      dest.milestones.length > 0 &&
      dest.milestones.every((m) => m.status === 'completed');

    if (allMilestonesDone) {
      return {
        ...dest,
        status: 'completed',
      };
    }

    if (!activeAssigned) {
      activeAssigned = true;
      let currentMilestoneAssigned = false;
      const updatedMilestones = dest.milestones.map((m) => {
        if (m.status === 'completed') return m;
        if (!currentMilestoneAssigned) {
          currentMilestoneAssigned = true;
          return { ...m, status: 'current' };
        }
        return { ...m, status: 'upcoming' };
      });
      return {
        ...dest,
        status: 'current',
        milestones: updatedMilestones,
      };
    }

    return {
      ...dest,
      status: 'upcoming',
      milestones: dest.milestones.map((m) =>
        m.status === 'completed' ? m : { ...m, status: 'upcoming' },
      ),
    };
  });
}

export function computeDashboardSummary(profile, journey) {
  const destinations = journey.destinations || [];
  const totalDestinations = destinations.length;
  const completedDestinations = destinations.filter((d) => d.status === 'completed').length;

  const allMilestones = destinations.flatMap((d) =>
    d.milestones.map((m) => ({ ...m, destinationId: d.id, destinationTitle: d.title })),
  );
  const totalMilestones = allMilestones.length;
  const completedMilestones = allMilestones.filter((m) => m.status === 'completed').length;
  const overallPercent =
    totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

  const currentDestination =
    destinations.find((d) => d.status === 'current') ||
    destinations[destinations.length - 1] ||
    null;

  const nextMilestone =
    currentDestination?.milestones.find((m) => m.status !== 'completed') || null;

  // Build real strengths & opportunities from user's actual skills + journey requirements
  const userSkillsMap = new Map(
    (profile.skills || []).map((s) => [s.name.toLowerCase(), s]),
  );

  const strengths = (profile.skills || [])
    .filter((s) => ['proficient', 'advanced', 'working'].includes(s.proficiency))
    .sort((a, b) => (PROFICIENCY_SCORE[b.proficiency] || 0) - (PROFICIENCY_SCORE[a.proficiency] || 0))
    .map((s) => ({
      name: s.name,
      proficiency: cap(s.proficiency),
      note:
        s.proficiency === 'advanced' || s.proficiency === 'proficient'
          ? 'Ready to apply inside real projects'
          : 'Working baseline you can compound quickly',
    }));

  // Opportunities: required skills in current + next destination that are missing or only 'familiar'
  const candidateDestinations = [];
  if (currentDestination) candidateDestinations.push(currentDestination);
  const nextDest = destinations.find(
    (d) => currentDestination && d.order === currentDestination.order + 1,
  );
  if (nextDest) candidateDestinations.push(nextDest);

  const oppSeen = new Set();
  const opportunities = [];
  for (const dest of candidateDestinations) {
    for (const reqSkill of dest.requiredSkills || []) {
      const key = reqSkill.toLowerCase();
      if (oppSeen.has(key)) continue;
      const existing = userSkillsMap.get(key);
      if (!existing || existing.proficiency === 'familiar') {
        oppSeen.add(key);
        opportunities.push({
          name: reqSkill,
          destinationId: dest.id,
          destinationTitle: dest.title,
          currentState: existing ? 'Familiar' : 'Not yet recorded',
          note: existing
            ? `Deepen inside ${dest.title}`
            : `Unlocks progress across ${dest.title}`,
        });
      }
    }
  }

  return {
    totalDestinations,
    completedDestinations,
    totalMilestones,
    completedMilestones,
    overallPercent,
    currentDestination,
    nextMilestone,
    strengths,
    opportunities: opportunities.slice(0, 5),
  };
}

export function bumpSkillScore(score) {
  return Math.min(4, score + 1);
}

export function scoreLabel(score) {
  return SCORE_TO_LEVEL[score] || 'Working';
}
