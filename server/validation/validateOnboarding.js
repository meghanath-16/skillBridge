export const ALLOWED_GOALS = [
  'Getting my first software engineering job.',
  'Becoming an AI engineer.',
  'Switching careers.',
  'Improving my existing technical skills.',
  'Still figuring things out.',
];

export const ALLOWED_STAGES = [
  'Just getting started.',
  'I know the fundamentals.',
  "I've built some projects.",
  'I can build applications independently.',
  'I already have professional experience.',
];

export const ALLOWED_LEARNING_STYLES = [
  'Practical projects.',
  'Structured lessons.',
  'Coding challenges.',
  'Reading and documentation.',
  'A combination.',
];

export const ALLOWED_PROFICIENCIES = [
  'familiar',
  'working',
  'proficient',
  'advanced',
];

export const ALLOWED_RHYTHMS = ['mornings', 'evenings', 'weekends', 'flexible'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sanitizeString(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function normalizeSkills(skills) {
  if (!Array.isArray(skills)) return [];
  const seen = new Set();
  const out = [];
  for (const item of skills) {
    if (!item || typeof item !== 'object') continue;
    const name = sanitizeString(item.name, 60);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const proficiency = ALLOWED_PROFICIENCIES.includes(item.proficiency)
      ? item.proficiency
      : 'working';
    out.push({ name, proficiency });
  }
  return out.slice(0, 30);
}

export function validateCompletedOnboarding(payload = {}) {
  const errors = {};

  const clientId = sanitizeString(payload.clientId, 120);
  if (!clientId) {
    errors.clientId = 'Missing session identifier.';
  }

  const profileType = payload.profileType === 'professional' ? 'professional' : 'student';

  const name = sanitizeString(payload.name, 80);
  const email = sanitizeString(payload.email, 120).toLowerCase();
  if (email && !EMAIL_RE.test(email)) {
    errors.email = 'Please enter a valid email address or leave it blank.';
  }

  const goal = sanitizeString(payload.goal, 120);
  if (!ALLOWED_GOALS.includes(goal)) {
    errors.goal = 'Please choose what you are working towards.';
  }

  const journeyStage = sanitizeString(payload.journeyStage, 120);
  if (!ALLOWED_STAGES.includes(journeyStage)) {
    errors.journeyStage = 'Please choose where you currently are in your journey.';
  }

  const skills = normalizeSkills(payload.skills);
  const requiresSkill =
    journeyStage && journeyStage !== 'Just getting started.';
  if (requiresSkill && skills.length === 0) {
    errors.skills = 'Add at least one technology or choose "Just getting started." in Step 2.';
  }

  const targetRoles = Array.isArray(payload.idealFuture?.targetRoles)
    ? [...new Set(payload.idealFuture.targetRoles.map((r) => sanitizeString(r, 60)).filter(Boolean))].slice(0, 5)
    : [];
  const careerGoals = sanitizeString(payload.idealFuture?.careerGoals, 800);

  if (targetRoles.length === 0 && careerGoals.length < 12) {
    errors.idealFuture = 'Pick at least one target role or write a short sentence about your goals.';
  }

  const mode = payload.timeAvailability?.mode === 'daily' ? 'daily' : 'weekly';
  const rawAmount = Number(payload.timeAvailability?.amount);
  const unit = mode === 'daily' ? 'minutes' : 'hours';
  const rhythm = ALLOWED_RHYTHMS.includes(payload.timeAvailability?.rhythm)
    ? payload.timeAvailability.rhythm
    : 'flexible';

  if (!Number.isFinite(rawAmount)) {
    errors.timeAvailability = 'Please choose a realistic time commitment.';
  } else if (mode === 'daily' && (rawAmount < 15 || rawAmount > 360)) {
    errors.timeAvailability = 'Daily availability should be between 15 minutes and 6 hours.';
  } else if (mode === 'weekly' && (rawAmount < 1 || rawAmount > 40)) {
    errors.timeAvailability = 'Weekly availability should be between 1 and 40 hours.';
  }

  const learningStyle = sanitizeString(payload.learningStyle, 100);
  if (!ALLOWED_LEARNING_STYLES.includes(learningStyle)) {
    errors.learningStyle = 'Please select your preferred learning style.';
  }

  const studentInfo = {
    degree: sanitizeString(payload.studentInfo?.degree, 100),
    graduationYear: sanitizeString(payload.studentInfo?.graduationYear, 12),
  };

  const professionalInfo = {
    currentRole: sanitizeString(payload.professionalInfo?.currentRole, 100),
    yearsExperience: sanitizeString(payload.professionalInfo?.yearsExperience, 24),
  };

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      clientId,
      profileType,
      name,
      email,
      studentInfo,
      professionalInfo,
      goal,
      journeyStage,
      skills,
      idealFuture: { targetRoles, careerGoals },
      timeAvailability: {
        mode,
        amount: Math.round(rawAmount),
        unit,
        rhythm,
      },
      learningStyle,
    },
  };
}
