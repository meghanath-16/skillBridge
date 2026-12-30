const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateStep(step, draft) {
  const errors = {};

  if (step === 1) {
    if (!draft.goal) {
      errors.goal = 'Choose the option that feels closest right now — you can always adjust later.';
    }
    if (draft.email && !EMAIL_RE.test(draft.email.trim())) {
      errors.email = 'Please enter a valid email address or leave this optional field blank.';
    }
  }

  if (step === 2) {
    if (!draft.journeyStage) {
      errors.journeyStage = 'Pick the statement that best reflects where you stand today.';
    }
  }

  if (step === 3) {
    const needsSkill = draft.journeyStage && draft.journeyStage !== 'Just getting started.';
    if (needsSkill && draft.skills.length === 0) {
      errors.skills = 'Add at least one skill you have touched, or go back and pick "Just getting started."';
    }
  }

  if (step === 4) {
    const hasRole = draft.idealFuture.targetRoles.length > 0;
    const hasGoalText = draft.idealFuture.careerGoals.trim().length >= 12;
    if (!hasRole && !hasGoalText) {
      errors.idealFuture = 'Pick at least one target role or share a brief sentence about where you want to go.';
    }
  }

  if (step === 5) {
    const amt = Number(draft.timeAvailability.amount);
    if (!Number.isFinite(amt)) {
      errors.timeAvailability = 'Please select a realistic time commitment.';
    } else if (draft.timeAvailability.mode === 'daily' && (amt < 15 || amt > 360)) {
      errors.timeAvailability = 'Daily availability should be between 15 minutes and 6 hours.';
    } else if (draft.timeAvailability.mode === 'weekly' && (amt < 1 || amt > 40)) {
      errors.timeAvailability = 'Weekly availability should be between 1 and 40 hours.';
    }
  }

  if (step === 6) {
    if (!draft.learningStyle) {
      errors.learningStyle = 'Select the way you naturally enjoy learning best.';
    }
  }

  return errors;
}

export function buildLocalPreviewProfile(draft) {
  const goalMap = {
    'Getting my first software engineering job.': {
      archetypeTitle: 'First-Role Builder',
      horizonLabel: 'Software Engineering',
      nextStepTitle: 'Map your strongest project against entry-level expectations',
      nextStepDescription:
        'Audit one existing project or starter idea to separate verified fundamentals from the architectural habits interviewers ask about.',
      focusAreas: ['Problem-solving fluency', 'End-to-end project proof'],
    },
    'Becoming an AI engineer.': {
      archetypeTitle: 'Applied AI Navigator',
      horizonLabel: 'AI Engineering',
      nextStepTitle: 'Baseline your Python, math intuition, and evaluation habits',
      nextStepDescription:
        'Verify which engineering foundations transfer directly so you spend your focus on applied AI systems rather than generic overviews.',
      focusAreas: ['Python & data fluency', 'Evaluation & deployment'],
    },
    'Switching careers.': {
      archetypeTitle: 'High-Leverage Pivoter',
      horizonLabel: 'Career Transition',
      nextStepTitle: 'Identify the thin bridge from your current lane to your target role',
      nextStepDescription:
        'Credit the judgment you already bring, then focus only on the missing foundations worth crossing first.',
      focusAreas: ['Transferable judgment', 'Focused core bridge'],
    },
    'Improving my existing technical skills.': {
      archetypeTitle: 'Deliberate Practitioner',
      horizonLabel: 'Technical Mastery',
      nextStepTitle: 'Isolate one architectural bottleneck worth deepening this month',
      nextStepDescription:
        'Move past introductory material into realistic trade-off scenarios that sharpen system design and reliability.',
      focusAreas: ['Systems depth', 'Debugging & architecture'],
    },
    'Still figuring things out.': {
      archetypeTitle: 'Calm Explorer',
      horizonLabel: 'Open Exploration',
      nextStepTitle: 'Compare three adjacent career horizons side by side',
      nextStepDescription:
        'No need to lock a label today. Explore how different engineering paths spend their week against what energizes you.',
      focusAreas: ['Strengths discovery', 'Comparing adjacent roles'],
    },
  };

  const base = goalMap[draft.goal] ?? goalMap['Still figuring things out.'];
  const isDaily = draft.timeAvailability.mode === 'daily';
  const amount = draft.timeAvailability.amount;
  const approxWeekly = isDaily ? Number(((amount * 6) / 60).toFixed(1)) : amount;
  const topSkills = draft.skills.slice(0, 3).map((s) => s.name);

  const stagePhrases = {
    'Just getting started.': 'starting from fresh foundations',
    'I know the fundamentals.': 'building on your fundamentals',
    "I've built some projects.": 'moving beyond early projects',
    'I can build applications independently.': 'building on independent project experience',
    'I already have professional experience.': 'carrying professional experience forward',
  };
  const rawContext =
    draft.profileType === 'professional' && draft.professionalInfo.currentRole
      ? `building forward from ${draft.professionalInfo.currentRole}`
      : stagePhrases[draft.journeyStage] || 'charting your path';
  const contextPhrase = draft.name
    ? rawContext
    : rawContext.charAt(0).toUpperCase() + rawContext.slice(1);

  return {
    archetypeTitle: base.archetypeTitle,
    horizonLabel: draft.idealFuture.targetRoles[0] || base.horizonLabel,
    headline: `${draft.name ? `${draft.name}, ` : ''}${contextPhrase} toward ${draft.idealFuture.targetRoles[0] || base.horizonLabel}.`,
    nextStepTitle: base.nextStepTitle,
    nextStepDescription: base.nextStepDescription,
    estimatedMinutes: isDaily ? Math.min(Math.max(amount, 20), 60) : Math.min(Math.max(Math.round((amount * 60) / 5), 25), 55),
    focusAreas: topSkills.length
      ? [`Build on ${topSkills.join(', ')}`, ...base.focusAreas]
      : base.focusAreas,
    paceNote: isDaily
      ? `${amount} minutes daily (~${approxWeekly} hrs/week) in ${draft.timeAvailability.rhythm} sessions.`
      : `${amount} hours weekly with a ${draft.timeAvailability.rhythm} rhythm.`,
    styleNote: draft.learningStyle || 'A combination.',
    generatedAt: new Date().toISOString(),
  };
}
