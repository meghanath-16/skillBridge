const GOAL_ARCHETYPES = {
  'Getting my first software engineering job.': {
    archetypeTitle: 'First-Role Builder',
    horizonLabel: 'Software Engineering',
    focusAreas: ['Problem-solving fluency', 'End-to-end project proof', 'Interview reasoning'],
    nextStepTitle: 'Map your strongest project against entry-level expectations',
    nextStepDescription:
      'Audit one existing project or starter idea to separate verified fundamentals from the exact architectural habits interviewers look for.',
  },
  'Becoming an AI engineer.': {
    archetypeTitle: 'Applied AI Navigator',
    horizonLabel: 'AI Engineering',
    focusAreas: ['Python & data fluency', 'Model evaluation habits', 'Production LLM/ML workflows'],
    nextStepTitle: 'Baseline your Python, math intuition, and evaluation habits',
    nextStepDescription:
      'Start by checking which core engineering foundations already transfer so you spend time on real applied AI systems instead of generic overviews.',
  },
  'Switching careers.': {
    archetypeTitle: 'High-Leverage Pivoter',
    horizonLabel: 'Career Transition',
    focusAreas: ['Transferable judgment', 'Focused core bridge', 'Portfolio evidence'],
    nextStepTitle: 'Identify the thin bridge from your current lane to your target role',
    nextStepDescription:
      'Credit the experience you already carry, then sequence only the missing technical foundations worth crossing first.',
  },
  'Improving my existing technical skills.': {
    archetypeTitle: 'Deliberate Practitioner',
    horizonLabel: 'Technical Mastery',
    focusAreas: ['Systems depth', 'Debugging & architecture', 'Reliable execution'],
    nextStepTitle: 'Isolate one architectural bottleneck worth deepening this month',
    nextStepDescription:
      'Move past tutorials into focused scenarios that sharpen judgment around trade-offs, performance, and maintainability.',
  },
  'Still figuring things out.': {
    archetypeTitle: 'Calm Explorer',
    horizonLabel: 'Open Exploration',
    focusAreas: ['Strengths discovery', 'Comparing adjacent roles', 'Low-pressure experiments'],
    nextStepTitle: 'Compare three adjacent career horizons side by side',
    nextStepDescription:
      'No need to commit today. Try a short reflection comparing how different roles spend their week against what energizes you.',
  },
};

const STYLE_NOTES = {
  'Practical projects.': 'Built around hands-on milestones that leave you with tangible work to show.',
  'Structured lessons.': 'Sequenced step by step so concepts stack cleanly without overwhelming jumps.',
  'Coding challenges.': 'Focused on short deliberate reps that sharpen instinct and debugging speed.',
  'Reading and documentation.': 'Grounded in crisp essays, primary docs, and clear mental models.',
  'A combination.': 'Balanced rhythm pairing concise concepts, real practice, and reflective checks.',
};

const STAGE_PHRASES = {
  'Just getting started.': 'starting from fresh foundations',
  'I know the fundamentals.': 'building on your fundamentals',
  "I've built some projects.": 'moving beyond early projects',
  'I can build applications independently.': 'building on independent project experience',
  'I already have professional experience.': 'carrying professional experience forward',
};

export function generateStartingProfile(data) {
  const base =
    GOAL_ARCHETYPES[data.goal] ?? GOAL_ARCHETYPES['Still figuring things out.'];

  const targetRole = data.idealFuture?.targetRoles?.[0];
  const horizonLabel = targetRole || base.horizonLabel;

  const isDaily = data.timeAvailability.mode === 'daily';
  const amount = data.timeAvailability.amount;
  const approxWeeklyHours = isDaily ? Number(((amount * 6) / 60).toFixed(1)) : amount;

  const paceNote = isDaily
    ? `${amount} minutes daily (~${approxWeeklyHours} hrs/week) in ${data.timeAvailability.rhythm} sessions.`
    : `${amount} hours weekly with a ${data.timeAvailability.rhythm} rhythm.`;

  const estimatedMinutes = isDaily ? Math.min(Math.max(amount, 20), 60) : Math.min(Math.max(Math.round((amount * 60) / 5), 25), 55);

  const greetingName = data.name ? `${data.name}, ` : '';
  const rawProfileContext =
    data.profileType === 'professional' && data.professionalInfo?.currentRole
      ? `building forward from ${data.professionalInfo.currentRole}`
      : STAGE_PHRASES[data.journeyStage] || 'charting your path';
  const profileContext = greetingName
    ? rawProfileContext
    : rawProfileContext.charAt(0).toUpperCase() + rawProfileContext.slice(1);

  const headline = `${greetingName}${profileContext} toward ${horizonLabel}.`;

  const topSkills = data.skills.slice(0, 3).map((s) => s.name);
  const focusAreas = topSkills.length
    ? [`Build on ${topSkills.join(', ')}`, ...base.focusAreas.slice(0, 2)]
    : base.focusAreas;

  return {
    archetypeTitle: base.archetypeTitle,
    headline,
    horizonLabel,
    nextStepTitle: base.nextStepTitle,
    nextStepDescription: base.nextStepDescription,
    estimatedMinutes,
    focusAreas,
    paceNote,
    styleNote: STYLE_NOTES[data.learningStyle] ?? STYLE_NOTES['A combination.'],
    generatedAt: new Date(),
  };
}
