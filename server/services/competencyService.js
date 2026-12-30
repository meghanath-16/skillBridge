import { CompetencyProfile } from '../models/CompetencyProfile.js';

const TRACK_COMPETENCIES = ['conceptual', 'codeComprehension', 'dsa', 'implementation', 'debugging', 'architecture'];

export async function getOrCreateCompetencyProfile(clientId) {
  let doc = await CompetencyProfile.findOne({ clientId });
  if (!doc) {
    doc = await CompetencyProfile.create({ clientId });
  }
  return doc;
}

function nextAdaptiveDifficulty(current, percent) {
  if (percent >= 80) {
    return current === 'foundational' ? 'intermediate' : 'advanced';
  }
  if (percent < 50) {
    return current === 'advanced' ? 'intermediate' : 'foundational';
  }
  return current;
}

function blendScore(existing, incoming, count) {
  if (existing === null || existing === undefined || count === 0) return Math.round(incoming);
  return Math.round(existing * 0.45 + incoming * 0.55);
}

/**
 * Update unified 6-competency evaluation scores, adaptive difficulty, weaknesses,
 * and 3-tier skill evidence (detected -> demonstrated -> verified).
 */
export async function applyEvaluationToProfiles({
  clientId,
  profile,
  track,
  competencyUpdates,
  percent,
  weaknesses = [],
  verifiedSkills = [],
  demonstratedSkills = [],
}) {
  const compDoc = await getOrCreateCompetencyProfile(clientId);
  const now = new Date();

  for (const key of TRACK_COMPETENCIES) {
    const incoming = competencyUpdates[key];
    if (incoming === null || incoming === undefined) continue;
    const prev = compDoc.competencies[key]?.score ?? null;
    const count = compDoc.competencies[key]?.attemptsCount || 0;
    const blended = blendScore(prev, incoming, count);
    let trend = 'steady';
    if (prev === null) trend = incoming >= 70 ? 'improving' : 'needs_focus';
    else if (blended > prev + 3) trend = 'improving';
    else if (blended < prev - 3) trend = 'needs_focus';

    compDoc.competencies[key] = {
      score: blended,
      attemptsCount: count + 1,
      lastEvidenceAt: now,
      trend,
    };
  }

  compDoc.adaptiveDifficulty[track] = nextAdaptiveDifficulty(
    compDoc.adaptiveDifficulty[track] || 'foundational',
    percent,
  );
  compDoc.totalEvaluations = (compDoc.totalEvaluations || 0) + 1;

  // Replace rolling weaknesses with latest concrete findings (capped at 8)
  const newWeaknessEntries = weaknesses.map((w) => ({
    label: w,
    competency: track,
    source: `${track} evaluation`,
    detectedAt: now,
  }));
  const mergedWeak = [...newWeaknessEntries, ...(compDoc.weaknesses || [])];
  const seen = new Set();
  compDoc.weaknesses = mergedWeak.filter((item) => {
    const k = item.label.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 8);

  compDoc.markModified('competencies');
  compDoc.markModified('adaptiveDifficulty');
  compDoc.markModified('weaknesses');
  await compDoc.save();

  // Promote 3-tier skill evidence honestly: detected < demonstrated < verified
  if (profile) {
    const tierRank = { detected: 1, demonstrated: 2, verified: 3 };
    const map = new Map(
      (profile.evidenceSkills || []).map((e) => [e.name.toLowerCase(), e]),
    );

    const promote = (skillName, tier, sourceLabel) => {
      if (!skillName) return;
      const key = skillName.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        if (tierRank[tier] > tierRank[existing.tier]) {
          existing.tier = tier;
        }
        if (!existing.sources.includes(sourceLabel)) {
          existing.sources.push(sourceLabel);
        }
        existing.lastScore = percent;
        existing.lastUpdatedAt = now;
      } else {
        map.set(key, {
          name: skillName,
          tier,
          sources: [sourceLabel],
          lastScore: percent,
          lastUpdatedAt: now,
        });
      }
    };

    demonstratedSkills.forEach((sk) => promote(sk, 'demonstrated', `${track} assessment`));
    verifiedSkills.forEach((sk) => promote(sk, 'verified', 'isolated development test suite'));

    profile.evidenceSkills = Array.from(map.values());
    profile.markModified('evidenceSkills');
    await profile.save();
  }

  return compDoc.toObject();
}

export function syncDetectedSkillsIntoEvidence(profile, skillNames = [], sourceLabel = 'GitHub') {
  const map = new Map(
    (profile.evidenceSkills || []).map((e) => [e.name.toLowerCase(), e]),
  );
  for (const raw of skillNames) {
    const name = String(raw || '').trim();
    if (!name) continue;
    const key = name.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      if (!existing.sources.includes(sourceLabel)) existing.sources.push(sourceLabel);
    } else {
      map.set(key, {
        name,
        tier: 'detected',
        sources: [sourceLabel],
        lastScore: null,
        lastUpdatedAt: new Date(),
      });
    }
  }
  profile.evidenceSkills = Array.from(map.values());
}
