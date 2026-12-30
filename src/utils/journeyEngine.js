import {
  bumpSkillScore,
  computeDashboardSummary,
  generateCareerJourney,
  recalculateJourneyStatuses,
  scoreLabel,
} from '../../server/services/journeyGenerator.js';

export { computeDashboardSummary, generateCareerJourney };

export function toggleLocalMilestone(profile, journey, milestoneId) {
  const now = new Date().toISOString();
  let targetDest = null;
  let targetMilestone = null;
  let prevDestStatus = null;

  const clonedDestinations = journey.destinations.map((dest) => ({
    ...dest,
    milestones: dest.milestones.map((m) => ({ ...m })),
    assessment: { ...dest.assessment },
  }));

  for (const dest of clonedDestinations) {
    const found = dest.milestones.find((m) => m.id === milestoneId);
    if (found) {
      targetDest = dest;
      targetMilestone = found;
      prevDestStatus = dest.status;
      break;
    }
  }

  if (!targetMilestone || !targetDest) {
    return { profile, journey, summary: computeDashboardSummary(profile, journey), unlockedDestinationId: null };
  }

  const markingComplete = targetMilestone.status !== 'completed';
  targetMilestone.status = markingComplete ? 'completed' : 'upcoming';
  targetMilestone.completedAt = markingComplete ? now : null;

  const nextDestinations = recalculateJourneyStatuses(clonedDestinations);
  const updatedDest = nextDestinations.find((d) => d.id === targetDest.id);

  let nextProfile = { ...profile, skills: (profile.skills || []).map((s) => ({ ...s })) };
  const nextGrowth = [...(journey.growthHistory || [])];
  const nextAchievements = [...(journey.achievements || [])];
  let unlockedDestinationId = null;

  if (markingComplete) {
    nextAchievements.unshift({
      id: `ach_ms_${Date.now()}`,
      date: now,
      kind: 'milestone',
      title: `Completed — ${targetMilestone.title}`,
      detail: `${targetDest.title} · ${targetMilestone.estimatedMinutes} min focused milestone.`,
    });

    if (targetMilestone.skillFocus) {
      const lower = targetMilestone.skillFocus.toLowerCase();
      const existing = nextProfile.skills.find((s) => s.name.toLowerCase() === lower);
      const scoreMap = { familiar: 1, working: 2, proficient: 3, advanced: 4 };
      const prevScore = existing ? scoreMap[existing.proficiency] || 1 : 0;
      const nextScore = prevScore === 0 ? 1 : bumpSkillScore(prevScore);

      if (nextScore > prevScore) {
        const fromLabel = prevScore === 0 ? 'Unrecorded' : scoreLabel(prevScore);
        const toLabel = scoreLabel(nextScore);
        if (existing) {
          existing.proficiency = toLabel.toLowerCase();
        } else {
          nextProfile.skills.push({
            name: targetMilestone.skillFocus,
            proficiency: toLabel.toLowerCase(),
          });
        }
        nextGrowth.unshift({
          id: `gr_ms_${Date.now()}`,
          date: now,
          skillName: targetMilestone.skillFocus,
          fromLevel: fromLabel,
          toLevel: toLabel,
          numericScore: nextScore,
          reason: `Completed "${targetMilestone.title}"`,
        });
      }
    }

    if (prevDestStatus !== 'completed' && updatedDest?.status === 'completed') {
      unlockedDestinationId = updatedDest.id;
      nextAchievements.unshift({
        id: `ach_dest_${Date.now()}`,
        date: now,
        kind: 'destination',
        title: `Destination reached — ${updatedDest.title}`,
        detail: 'All milestones completed for this stage. Your next destination is now open.',
      });
    }
  }

  const nextJourney = {
    ...journey,
    destinations: nextDestinations,
    growthHistory: nextGrowth,
    achievements: nextAchievements,
    lastUnlockedDestinationId: unlockedDestinationId,
  };

  return {
    profile: nextProfile,
    journey: nextJourney,
    summary: computeDashboardSummary(nextProfile, nextJourney),
    unlockedDestinationId,
  };
}

export function recordLocalAssessment(profile, journey, destinationId, outcome) {
  const now = new Date().toISOString();
  const nextDestinations = journey.destinations.map((d) =>
    d.id === destinationId
      ? {
          ...d,
          assessment: {
            ...d.assessment,
            status: 'completed',
            outcome,
            completedAt: now,
          },
        }
      : d,
  );
  const target = nextDestinations.find((d) => d.id === destinationId);
  const nextAchievements = target
    ? [
        {
          id: `ach_as_${Date.now()}`,
          date: now,
          kind: 'assessment',
          title: `Assessment recorded — ${target.assessment.title}`,
          detail: `Self-calibration outcome: ${outcome} (${target.title}).`,
        },
        ...(journey.achievements || []),
      ]
    : journey.achievements || [];

  const nextJourney = {
    ...journey,
    destinations: nextDestinations,
    achievements: nextAchievements,
  };

  return {
    profile,
    journey: nextJourney,
    summary: computeDashboardSummary(profile, nextJourney),
  };
}
