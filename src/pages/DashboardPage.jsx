import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  ExternalLink,
  GitBranch,
  UserCheck,
  Video,
} from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import { Button, ButtonLink } from '../components/ui/Button';
import { SectionKicker } from '../components/ui/Interactive';
import { EditorialLoading } from '../components/ui/States';
import { AppShell } from '../components/layout/AppShell';
import {
  addLearnedLogEntry,
  fetchDashboardPayload,
} from '../services/dashboardApi';

function formatDate(raw) {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const STATE_BADGE = {
  verified: { label: 'Proven', cls: 'border-verdigris bg-verdigris-wash text-verdigris' },
  partial: { label: 'Developing', cls: 'border-amber bg-amber-wash text-amber-text' },
  failed: { label: 'Gap Found', cls: 'border-sienna bg-sienna-wash text-sienna' },
  untested: { label: 'Not Tested', cls: 'border-rule bg-paper-sunken text-ink-muted' },
};

const PLATFORM_BADGE = (active) =>
  active
    ? 'border-verdigris bg-verdigris-wash text-verdigris'
    : 'border-rule-subtle bg-paper-sunken text-ink-muted';

export function DashboardPage() {
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [learnedTopic, setLearnedTopic] = useState('');
  const [learnedNote, setLearnedNote] = useState('');
  const [savingLog, setSavingLog] = useState(false);

  const load = () => {
    setLoading(true);
    fetchDashboardPayload()
      .then((data) => setPayload(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddLearned = async (e) => {
    e.preventDefault();
    if (!payload || !learnedTopic.trim()) return;
    setSavingLog(true);
    try {
      const updated = await addLearnedLogEntry(payload, {
        topic: learnedTopic.trim(),
        note: learnedNote.trim(),
        goalTag: payload.journey?.targetCareer || payload.profile?.goal || '',
      });
      setPayload(updated);
      setLearnedTopic('');
      setLearnedNote('');
    } finally {
      setSavingLog(false);
    }
  };

  if (loading) {
    return <EditorialLoading label="Loading your personal dashboard…" />;
  }

  if (!payload) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-paper text-ink px-6 text-center">
        <BrandMark className="h-7 w-7 mb-6" />
        <p className="type-kicker text-amber-text mb-3">Personal Command Center</p>
        <h1 className="type-display text-ink mb-4 max-w-[20ch]">
          Set your goals and link your profiles to begin.
        </h1>
        <p className="type-body text-ink-secondary max-w-[48ch] mb-8">
          Once you complete onboarding, this dashboard brings together your personal details, GitHub code analysis, certifications, claimed vs proven test results, and daily learning tracker.
        </p>
        <ButtonLink to="/onboarding" variant="primary" size="lg">
          <span>Start onboarding</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
        </ButtonLink>
      </div>
    );
  }

  const {
    profile,
    journey,
    claimedVsProven = { rows: [], counts: {} },
    githubIntelligence = {},
    completedTests = [],
    latestDiagnosticOutcome = null,
    certifications = { saved: [], recommended: [] },
    personalizedResources = [],
    vaultCount = 0,
    persistedIn,
  } = payload;

  const pc = profile.platformConnections || {};
  const socialProfiles = [
    { name: 'GitHub', handle: profile.github?.username || '', active: Boolean(profile.github?.username), extra: githubIntelligence.analyzedCount ? `${githubIntelligence.analyzedCount} repo(s) analyzed` : '' },
    { name: 'LeetCode', handle: profile.leetcode?.username || '', active: Boolean(profile.leetcode?.username), extra: profile.leetcode?.totalSolved ? `${profile.leetcode.totalSolved} solved` : '' },
    { name: 'LinkedIn', handle: pc.linkedin?.profileUrl ? 'Linked' : '', active: Boolean(pc.linkedin?.profileUrl || pc.linkedin?.headline), extra: pc.linkedin?.headline || '' },
    { name: 'HackerRank', handle: pc.hackerrank?.username || '', active: Boolean(pc.hackerrank?.username), extra: pc.hackerrank?.verifiedSkills?.length ? `${pc.hackerrank.verifiedSkills.length} verified skill(s)` : '' },
    { name: 'Kaggle', handle: pc.kaggle?.username || '', active: Boolean(pc.kaggle?.username), extra: '' },
  ];

  const interests = profile.idealFuture?.targetRoles || [];
  const counts = claimedVsProven.counts || {};

  return (
    <AppShell persistedIn={persistedIn} userName={profile.name}>
      {/* Band 1: Personal Header, Goals, Interests & All Connected Profiles */}
      <section className="pt-10 pb-10 border-b border-rule space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[700px]">
            <SectionKicker
              index="Dashboard"
              label={`${profile.profileType === 'professional' ? 'Professional' : 'Student'} · Personal Tracker`}
              className="mb-3"
            />
            <h1 className="type-display text-ink mb-3">
              {profile.name ? `${profile.name}’s Learning & Proof Ledger.` : 'Your Learning & Proof Ledger.'}
            </h1>
            <p className="type-body-lg text-ink-secondary">
              Goal: <strong className="text-ink font-medium">{profile.goal || journey?.targetCareer || 'Not set'}</strong>
              {interests.length > 0 && ` · Interests: ${interests.join(', ')}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink to="/assess" variant="primary" size="md">
              <span>Take Assignments</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </ButtonLink>
            <ButtonLink to="/profile" variant="secondary" size="md">
              <span>Edit Profile &amp; Sync</span>
            </ButtonLink>
          </div>
        </div>

        {/* Personal Details Strip + 5 Social Handles */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 border border-rule border-t-2 border-t-amber bg-paper-elevated p-5 space-y-3 text-[13.5px]">
            <div className="flex items-center justify-between">
              <span className="type-kicker text-amber-text inline-flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5" />
                Personal Information
              </span>
              <span className="font-index text-[10px] uppercase text-ink-muted">{vaultCount} Vault doc(s)</span>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
              <div>
                <dt className="font-index text-[10px] uppercase text-ink-muted">Email</dt>
                <dd className="text-ink truncate">{profile.email || '—'}</dd>
              </div>
              <div>
                <dt className="font-index text-[10px] uppercase text-ink-muted">
                  {profile.profileType === 'professional' ? 'Role / Exp' : 'Degree / Grad'}
                </dt>
                <dd className="text-ink truncate">
                  {profile.profileType === 'professional'
                    ? `${profile.professionalInfo?.currentRole || '—'} ${profile.professionalInfo?.yearsExperience ? `(${profile.professionalInfo.yearsExperience})` : ''}`
                    : `${profile.studentInfo?.degree || '—'} ${profile.studentInfo?.graduationYear || ''}`}
                </dd>
              </div>
              <div>
                <dt className="font-index text-[10px] uppercase text-ink-muted">Learning Style</dt>
                <dd className="text-ink">{profile.learningStyle || '—'}</dd>
              </div>
              <div>
                <dt className="font-index text-[10px] uppercase text-ink-muted">Time Commitment</dt>
                <dd className="text-ink">
                  {profile.timeAvailability?.amount ? `${profile.timeAvailability.amount} ${profile.timeAvailability.unit} / ${profile.timeAvailability.mode === 'daily' ? 'day' : 'week'}` : '—'}
                </dd>
              </div>
            </dl>
            {profile.resume?.summary && (
              <p className="border-t border-rule-subtle pt-2.5 text-[12.5px] text-ink-secondary line-clamp-2">
                <strong className="text-ink font-medium">Resume:</strong> {profile.resume.summary}
              </p>
            )}
          </div>

          <div className="lg:col-span-7 border border-rule border-t-2 border-t-verdigris bg-paper-elevated p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="type-kicker text-verdigris">Connected Coding &amp; Social Handles</span>
              <Link to="/auth" className="font-index text-[10px] uppercase text-amber-text hover:underline">
                Update handles →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {socialProfiles.map((sp) => (
                <div key={sp.name} className="border border-rule-subtle bg-paper p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[13.5px] text-ink">{sp.name}</span>
                    <span className={`font-index text-[9.5px] uppercase px-1.5 py-0.5 border ${PLATFORM_BADGE(sp.active)}`}>
                      {sp.active ? 'Linked' : 'None'}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-ink-secondary truncate">{sp.handle || 'Not provided'}</p>
                  {sp.extra && <p className="text-[11px] text-ink-muted truncate">{sp.extra}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Band 2: CLAIMED VS PROVEN — What You Put vs What You Actually Know */}
      <section className="py-12 border-b border-rule space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="type-kicker text-amber-text mb-1.5">Reality Check · Claimed vs Assessed</p>
            <h2 className="type-section text-ink">What you say you know vs what your tests proved.</h2>
          </div>
          <div className="flex flex-wrap gap-2 font-index text-[10.5px] uppercase">
            <span className="border border-verdigris bg-verdigris-wash text-verdigris px-2.5 py-1">Proven: {counts.verifiedCount || 0}</span>
            <span className="border border-amber bg-amber-wash text-amber-text px-2.5 py-1">Developing: {counts.partialCount || 0}</span>
            <span className="border border-sienna bg-sienna-wash text-sienna px-2.5 py-1">Gaps: {counts.failedCount || 0}</span>
            <span className="border border-rule bg-paper-sunken text-ink-muted px-2.5 py-1">Untested: {counts.untestedCount || 0}</span>
          </div>
        </div>

        <div className="overflow-x-auto border border-rule bg-paper-elevated">
          {claimedVsProven.rows.length === 0 ? (
            <div className="p-8 text-center text-[14px] text-ink-secondary">
              No skills listed or detected yet. Add technologies in <Link to="/profile" className="text-amber-text underline">Profile</Link> or sync GitHub to compare them against your test scores.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-[13.5px]">
              <thead>
                <tr className="border-b border-rule bg-paper-sunken/70 font-index text-[10px] uppercase text-ink-muted">
                  <th className="py-3 px-4">Technology / Skill</th>
                  <th className="py-3 px-3">What You Claimed / Source</th>
                  <th className="py-3 px-3">Test Score</th>
                  <th className="py-3 px-3">Verdict</th>
                  <th className="py-3 px-4">Next Step</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule-subtle">
                {claimedVsProven.rows.map((row) => {
                  const badge = STATE_BADGE[row.provenState] || STATE_BADGE.untested;
                  return (
                    <tr key={row.skill} className="hover:bg-paper-sunken/35">
                      <td className="py-3 px-4 font-medium text-ink">{row.skill}</td>
                      <td className="py-3 px-3 text-ink-secondary">
                        <span className="capitalize">{row.claimedLevel || '—'}</span>
                        {row.claimedSources.length > 0 && (
                          <span className="block font-mono text-[10.5px] text-ink-muted">{row.claimedSources.join(' · ')}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-index text-ink tabular-nums">
                        {row.provenScore !== null ? `${row.provenScore}% (${row.passedCount}/${row.testedCount})` : '—'}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`inline-block font-index text-[10px] uppercase px-2 py-0.5 border ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <Link to={row.actionPath} className="font-index text-[10.5px] uppercase text-amber-text hover:underline whitespace-nowrap">
                          {row.provenState === 'untested' ? 'Test now →' : row.provenState === 'failed' ? 'Fix with Tutor →' : row.provenState === 'partial' ? 'Study gap →' : 'Advance →'}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Band 3: Completed Tests + 70% Gate Status  |  GitHub Analyzed Intelligence */}
      <section className="py-12 border-b border-rule grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="type-kicker text-amber-text">Completed Tests &amp; Diagnostic Results ({completedTests.length})</p>
            <Link to="/assess" className="font-index text-[10px] uppercase text-amber-text hover:underline">Open Studio →</Link>
          </div>

          {latestDiagnosticOutcome && !latestDiagnosticOutcome.passedGate && (
            <div className="border-l-2 border-sienna bg-sienna-wash/45 p-4 text-[13px] space-y-2">
              <p className="font-index text-[10px] uppercase text-sienna">
                Below 70% Gate ({latestDiagnosticOutcome.percent}%)
              </p>
              <p className="text-ink">{latestDiagnosticOutcome.summaryMessage}</p>
              <Link to="/assess" className="inline-flex items-center gap-1 font-index text-[10.5px] uppercase text-ink hover:text-amber-text underline">
                Open Big Mastery Test &amp; Roadmap →
              </Link>
            </div>
          )}

          {completedTests.length === 0 ? (
            <div className="border border-rule bg-paper-elevated p-6 space-y-3">
              <p className="font-editorial italic text-[17px] text-ink-secondary">
                No completed tests yet. Take your assignments so SkillBridge can compare what you claim against real evidence.
              </p>
              <ButtonLink to="/assess" variant="primary" size="sm">Start diagnostic test</ButtonLink>
            </div>
          ) : (
            <ul className="border border-rule bg-paper-elevated divide-y divide-rule-subtle">
              {completedTests.slice(0, 6).map((t) => (
                <li key={t.id} className="p-4 flex items-center justify-between gap-3 text-[13.5px]">
                  <div className="min-w-0">
                    <p className="font-medium text-ink truncate">{t.title}</p>
                    <p className="font-index text-[10px] uppercase text-ink-muted">
                      {t.track.replace('_', ' ')} · {t.difficulty} · {formatDate(t.completedAt)}
                    </p>
                  </div>
                  <span className={`font-index text-[13px] shrink-0 ${t.percent >= 70 ? 'text-verdigris' : 'text-sienna'}`}>
                    {t.percent}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="type-kicker text-verdigris inline-flex items-center gap-1.5">
              <GitBranch className="h-3.5 w-3.5" />
              GitHub Analyzed Intelligence ({githubIntelligence.analyzedCount || 0})
            </p>
            <Link to="/github" className="font-index text-[10px] uppercase text-amber-text hover:underline">Open GitHub Studio →</Link>
          </div>

          {githubIntelligence.repositories?.length > 0 ? (
            <div className="space-y-3">
              {githubIntelligence.repositories.slice(0, 3).map((r) => (
                <div key={r.repoFullName} className="border border-rule bg-paper-elevated p-4 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-medium text-[15px] text-ink">{r.repoFullName}</h3>
                    <span className="font-index text-[10px] uppercase text-verdigris">{r.evidenceCount} evidence</span>
                  </div>
                  <p className="text-[12.5px] text-ink-secondary line-clamp-2">{r.aiSummary}</p>
                  <p className="font-mono text-[11px] text-ink-muted">
                    {[...r.languages, ...r.frameworks].slice(0, 6).join(' · ') || 'No frameworks detected'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="border border-rule bg-paper-elevated p-6 space-y-2">
              <p className="text-[14px] text-ink-secondary">
                {githubIntelligence.username
                  ? `GitHub handle @${githubIntelligence.username} is linked (${githubIntelligence.availableReposCount || 0} repos fetched). Analyze a repository to extract architecture & skill evidence.`
                  : 'No GitHub repositories analyzed yet. Connect your handle on Profile → Integrations.'}
              </p>
              <Link to="/github" className="inline-flex items-center gap-1 font-index text-[10.5px] uppercase text-amber-text hover:underline">
                Open GitHub Studio →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Band 4: Certifications (Saved + Recommended)  |  Personalized Learning Resources */}
      <section className="py-12 border-b border-rule grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 space-y-4">
          <p className="type-kicker text-sage inline-flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5" />
            Certifications (Earned &amp; Recommended)
          </p>
          {certifications.saved?.length > 0 && (
            <div className="border border-verdigris/40 bg-verdigris-wash/35 p-4 space-y-1.5 text-[13px]">
              <p className="font-index text-[10px] uppercase text-verdigris">Earned / Saved ({certifications.saved.length})</p>
              {certifications.saved.map((c) => (
                <p key={c.id || c.title} className="text-ink font-medium">✓ {c.title}{c.issuer ? ` — ${c.issuer}` : ''}</p>
              ))}
            </div>
          )}
          <ul className="border border-rule bg-paper-elevated divide-y divide-rule-subtle">
            {(certifications.recommended || []).map((c) => (
              <li key={c.id} className="p-4 flex items-start justify-between gap-3 text-[13.5px]">
                <div>
                  <p className="font-medium text-ink">{c.title}</p>
                  <p className="text-[12px] text-ink-muted">{c.provider} · {c.difficulty}</p>
                </div>
                <a href={c.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-index text-[10px] uppercase text-amber-text hover:underline shrink-0">
                  <span>Official</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="type-kicker text-amber-text">Recommended Materials &amp; Videos for Your Gaps</p>
            <Link to="/tutor" className="font-index text-[10px] uppercase text-amber-text hover:underline">Ask AI Tutor →</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {personalizedResources.map((r, i) => (
              <a
                key={i}
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-rule bg-paper-elevated p-3.5 flex items-start justify-between gap-2 hover:border-amber transition-colors text-[13px]"
              >
                <span className="inline-flex items-start gap-2 min-w-0">
                  {r.kind === 'video' ? (
                    <Video className="h-4 w-4 text-sienna shrink-0 mt-0.5" />
                  ) : (
                    <BookOpen className="h-4 w-4 text-amber-text shrink-0 mt-0.5" />
                  )}
                  <span className="min-w-0">
                    <span className="block font-medium text-ink leading-snug">{r.title}</span>
                    <span className="font-index text-[9.5px] uppercase text-ink-muted">{r.provider} · {r.kind}</span>
                  </span>
                </span>
                <ExternalLink className="h-3.5 w-3.5 text-ink-muted shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Band 5: Personal Goal & What I Learned Today Tracker */}
      <section className="py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-3">
          <p className="type-kicker text-amber-text">What You Learned Tracker</p>
          <h2 className="type-section text-ink">Log today’s real takeaway.</h2>
          <form onSubmit={handleAddLearned} className="space-y-3 pt-1">
            <input
              type="text"
              value={learnedTopic}
              onChange={(e) => setLearnedTopic(e.target.value)}
              placeholder="Topic learned (e.g., Auth flows, database indexing)"
              className="w-full border border-rule bg-paper-elevated px-3.5 py-2.5 text-[14px] text-ink rounded-[3px] focus:outline-none focus:border-amber"
              required
            />
            <textarea
              rows={2}
              value={learnedNote}
              onChange={(e) => setLearnedNote(e.target.value)}
              placeholder="What you built, understood, or fixed"
              className="w-full border border-rule bg-paper-elevated px-3.5 py-2 text-[13.5px] text-ink rounded-[3px] focus:outline-none focus:border-amber"
            />
            <Button type="submit" variant="primary" size="sm" disabled={savingLog || !learnedTopic.trim()}>
              {savingLog ? 'Saving…' : 'Log learned topic'}
            </Button>
          </form>
        </div>

        <div className="lg:col-span-7">
          <p className="type-kicker text-ink-muted mb-3">Saved Learning Log ({(journey?.learnedLog || []).length})</p>
          {(journey?.learnedLog || []).length === 0 ? (
            <p className="border border-rule-subtle bg-paper-sunken/60 p-6 font-editorial italic text-[17px] text-ink-secondary">
              Nothing logged yet — record what you studied today to track real progress alongside your test scores.
            </p>
          ) : (
            <ul className="border border-rule bg-paper-elevated divide-y divide-rule-subtle max-h-[280px] overflow-y-auto">
              {(journey.learnedLog || []).slice(0, 12).map((entry) => (
                <li key={entry.id} className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-[14px] text-ink">{entry.topic}</p>
                    {entry.note && <p className="text-[13px] text-ink-secondary mt-0.5">{entry.note}</p>}
                  </div>
                  <span className="font-index text-[10px] text-ink-muted shrink-0">{formatDate(entry.date)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </AppShell>
  );
}
