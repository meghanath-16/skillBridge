import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ExternalLink, Flame } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { ButtonLink } from '../components/ui/Button';
import { SectionKicker, SegmentedTabs } from '../components/ui/Interactive';
import { GrowthTimeline } from '../components/dashboard/GrowthTimeline';
import { EditorialEmptyState, EditorialErrorState, EditorialLoading } from '../components/ui/States';
import { DRAW_EASE } from '../components/ui/MotionPrimitives';
import { fetchAnalyticsData } from '../services/appApi';

const EVIDENCE_LABELS = {
  detected: 'Detected',
  implemented: 'Implemented',
  comprehension_verified: 'Comprehension',
  assessment_verified: 'Assessment Verified',
  independently_demonstrated: 'Indep. Demonstrated',
};

const DIMENSION_LABELS = [
  ['knowledge', 'Knowledge'],
  ['problemSolving', 'Problem Solving (DSA)'],
  ['practicalImplementation', 'Practical Impl.'],
  ['debugging', 'Debugging'],
  ['architecture', 'Architecture'],
];

const COMPARISON_LABELS = [
  ['knowledge', 'Knowledge'],
  ['algorithm', 'DSA'],
  ['development', 'Development'],
  ['project', 'Project Eval'],
  ['systemDesign', 'System Design'],
];

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [skillFilter, setSkillFilter] = useState('weak');
  const [selectedSkillKey, setSelectedSkillKey] = useState('');
  const [historyTab, setHistoryTab] = useState('knowledge');
  const [hoveredPoint, setHoveredPoint] = useState(null);

  const loadAnalytics = () => {
    setLoading(true);
    setError('');
    fetchAnalyticsData()
      .then((res) => {
        setData(res);
        const firstWeak = res?.strengthsAndWeaknesses?.weaknesses?.[0] || res?.skills?.[0];
        if (firstWeak) setSelectedSkillKey(firstWeak.name.toLowerCase());
      })
      .catch((err) => setError(err.message || 'Unable to load analytics.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <AppShell>
        <EditorialLoading label="Compiling evidence-based analytics…" />
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <EditorialErrorState message={error} onRetry={loadAnalytics} />
      </AppShell>
    );
  }

  if (!data) {
    return (
      <AppShell>
        <EditorialEmptyState
          kicker="Analytics"
          title="No progress recorded yet."
          body="Complete onboarding to establish your baseline before tracking technical readiness and assessment evidence."
          ctaLabel="Begin onboarding"
          ctaTo="/onboarding"
        />
      </AppShell>
    );
  }

  const pts = data.readinessPoints || [];
  const svgW = 680;
  const svgH = 220;
  const coords = pts.map((p, idx) => ({
    x: pts.length <= 1 ? svgW / 2 : 48 + (idx / (pts.length - 1)) * (svgW - 96),
    y: svgH - 42 - (Math.max(0, Math.min(100, p.percent)) / 100) * (svgH - 72),
    ...p,
  }));
  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');

  const allSkills = data.skills || [];
  const visibleSkills =
    skillFilter === 'weak'
      ? (data.strengthsAndWeaknesses?.weaknesses || [])
      : skillFilter === 'strong'
        ? (data.strengthsAndWeaknesses?.strengths || [])
        : allSkills;
  const selectedSkill =
    allSkills.find((s) => s.name.toLowerCase() === selectedSkillKey) ||
    visibleSkills[0] ||
    null;

  const consistency = data.consistency || {};
  const weekly = data.periodSummaries?.weekly || {};
  const monthly = data.periodSummaries?.monthly || {};
  const readiness = data.careerReadiness || {};
  const gh = data.githubEvidence || {};
  const vault = data.vaultActivity || {};
  const goals = data.completedGoalsAndCerts || {};

  return (
    <AppShell persistedIn={data.persistedIn} userName={data.userName}>
      {/* Band 1: Monograph Header + Consistency Strip */}
      <section className="pt-12 pb-12 border-b border-rule grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
        <div className="lg:col-span-8">
          <SectionKicker index="Analytics" label="Evidence-Based Development Ledger" className="mb-4" />
          <h1 className="type-display text-ink max-w-[22ch] mb-5">
            Real technical movement toward{' '}
            <span className="italic text-ink-secondary">{data.targetCareer}.</span>
          </h1>
          <p className="type-body-lg text-ink-secondary max-w-[60ch]">
            Overall assessed proficiency:{' '}
            <strong className="text-ink font-medium tabular-nums">
              {data.overallProficiency !== null ? `${data.overallProficiency}%` : 'Unassessed'}
            </strong>{' '}
            · Roadmap:{' '}
            <span className="font-index text-[14px] text-ink">
              {data.overallPercent}% ({goals.completedMilestones}/{goals.totalMilestones} milestones)
            </span>
          </p>
        </div>

        <div className="lg:col-span-4 border border-rule border-t-2 border-t-amber bg-paper-elevated p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="type-kicker text-amber-text inline-flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5" strokeWidth={1.5} />
              Consistency
            </span>
            <span className="font-index text-[11px] text-verdigris">
              {consistency.weeklyCompleted || 0}/{consistency.weeklyGoalTarget || 4} weekly goal
            </span>
          </div>
          <p className="font-editorial text-[28px] text-ink leading-none tabular-nums">
            {consistency.currentStreak || 0}d streak{' '}
            <span className="text-[14px] font-sans text-ink-muted">
              (best {consistency.longestStreak || 0}d)
            </span>
          </p>
          <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1" aria-label="14 day activity strip">
            {(consistency.last14Days || []).map((d) => (
              <div
                key={d.date}
                title={`${d.date}: ${d.active ? 'Active' : 'No activity'}`}
                className={`h-4 border ${d.active ? 'bg-amber border-amber' : 'bg-paper-sunken border-rule-subtle'}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Band 2: Honest empty-history guidance for new users */}
      {!data.hasAssessmentHistory && (
        <section className="my-8 border-l-2 border-amber bg-amber-wash/35 px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-[60ch]">
            <p className="type-kicker text-amber-text mb-1">No Assessment History Yet</p>
            <p className="text-[14.5px] text-ink-secondary">
              SkillBridge never displays placeholder scores or synthetic trends. Complete one Knowledge, DSA, Project, or System Design check to begin plotting real progression.
            </p>
          </div>
          <ButtonLink to="/assess" variant="primary" size="sm">
            <span>Start first evaluation</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </ButtonLink>
        </section>
      )}

      {/* Band 3: Evaluation Trajectory + 5 Competency Dimensions + 5-State Counts */}
      <section className="py-14 border-b border-rule grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="type-kicker text-amber-text mb-2">01 · Assessment Score Trajectory</p>
              <h2 className="type-section text-ink">Across every verified check.</h2>
            </div>
            {hoveredPoint && (
              <span className="font-index text-[11px] text-ink bg-paper-sunken border border-rule px-2.5 py-1">
                {hoveredPoint.title} · {hoveredPoint.percent}%
              </span>
            )}
          </div>

          <div className="border border-rule bg-paper-elevated p-5 overflow-x-auto">
            {coords.length === 0 ? (
              <div className="py-16 text-center font-editorial italic text-[18px] text-ink-muted">
                Trajectory plots appear automatically after your first graded submission.
              </div>
            ) : (
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full min-w-[460px] h-auto block" fill="none" role="img" aria-label="Assessment score progression">
                {[0, 25, 50, 75, 100].map((val) => {
                  const y = svgH - 42 - (val / 100) * (svgH - 72);
                  return (
                    <g key={val}>
                      <line x1={40} y1={y} x2={svgW - 24} y2={y} stroke="var(--color-rule-subtle)" strokeWidth="0.9" />
                      <text x="10" y={y + 4} fontSize="10" fontFamily="var(--font-mono)" fill="var(--color-ink-muted)">{val}%</text>
                    </g>
                  );
                })}
                {coords.length > 1 && (
                  <motion.path
                    d={linePath}
                    stroke="var(--color-amber)"
                    strokeWidth="2.2"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, ease: DRAW_EASE }}
                  />
                )}
                {coords.map((c, i) => (
                  <g
                    key={`${c.label}-${i}`}
                    onMouseEnter={() => setHoveredPoint(c)}
                    onMouseLeave={() => setHoveredPoint(null)}
                    className="cursor-pointer"
                  >
                    <circle cx={c.x} cy={c.y} r="6" fill="var(--color-paper-elevated)" stroke="var(--color-amber)" strokeWidth="2" />
                    <text x={c.x} y={c.y - 12} textAnchor="middle" fontSize="10.5" fontFamily="var(--font-mono)" fill="var(--color-ink)">
                      {c.percent}%
                    </text>
                    <text x={c.x} y={svgH - 14} textAnchor="middle" fontSize="9.5" fontFamily="var(--font-mono)" fill="var(--color-ink-muted)">
                      {c.label}
                    </text>
                  </g>
                ))}
              </svg>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="type-kicker text-amber-text mb-2">Evidence-Based Breakdown</p>
            <h3 className="font-editorial text-[24px] text-ink mb-4">Five capability dimensions.</h3>
            <div className="space-y-4">
              {DIMENSION_LABELS.map(([key, label]) => {
                const val = data.dimensions?.[key];
                return (
                  <div key={key}>
                    <div className="flex justify-between text-[13.5px] mb-1">
                      <span className="text-ink">{label}</span>
                      <span className="font-index text-[11.5px] text-ink-muted tabular-nums">
                        {val !== null && val !== undefined ? `${val}%` : 'Unassessed'}
                      </span>
                    </div>
                    <div className="relative h-3 flex items-center" aria-hidden="true">
                      <div className="absolute inset-x-0 h-px bg-rule" />
                      {val !== null && val !== undefined && (
                        <>
                          <div className={`absolute left-0 h-[3px] ${val >= 75 ? 'bg-verdigris' : 'bg-amber'}`} style={{ width: `${val}%` }} />
                          <span className={`absolute h-2 w-2 -ml-1 rounded-full ${val >= 75 ? 'bg-verdigris' : 'bg-amber'}`} style={{ left: `${val}%` }} />
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-rule pt-5">
            <p className="font-index text-[10px] uppercase text-ink-muted mb-3">Skill Evidence Distribution</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5 text-[12.5px]">
              {Object.entries(EVIDENCE_LABELS).map(([k, lbl]) => (
                <div key={k} className="flex items-baseline justify-between border-b border-rule-subtle pb-1">
                  <span className="text-ink-secondary">{lbl}</span>
                  <span className="font-index text-ink">{data.evidenceStateCounts?.[k] || 0}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Band 4: Weekly & Monthly Summaries + Previous vs Current Comparison */}
      <section className="py-12 border-b border-rule grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-5">
          <p className="type-kicker text-amber-text">02 · Improvement Summaries</p>
          <div className="divide-y divide-rule-subtle border-y border-rule">
            {[['Last 7 Days', weekly], ['Last 30 Days', monthly]].map(([title, win]) => (
              <div key={title} className="py-4 flex items-baseline justify-between gap-4">
                <div>
                  <p className="font-editorial text-[21px] text-ink">{title}</p>
                  <p className="text-[13px] text-ink-secondary">
                    {win.totalActivities || 0} activit{win.totalActivities === 1 ? 'y' : 'ies'} (prior: {win.previousActivities || 0}) · {win.assessmentsCount || 0} graded
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-index text-[16px] text-ink tabular-nums">
                    {win.avgScore !== null && win.avgScore !== undefined ? `${win.avgScore}%` : '—'}
                  </p>
                  {win.scoreDelta !== null && win.scoreDelta !== undefined && (
                    <p className={`font-index text-[11px] ${win.scoreDelta >= 0 ? 'text-verdigris' : 'text-sienna'}`}>
                      {win.scoreDelta >= 0 ? '+' : ''}{win.scoreDelta}% vs prior
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <p className="type-kicker text-amber-text">Previous vs Current Assessments</p>
          <div className="overflow-x-auto border border-rule bg-paper-elevated">
            <table className="w-full text-left border-collapse text-[13.5px]">
              <thead>
                <tr className="border-b border-rule font-index text-[10px] uppercase text-ink-muted">
                  <th className="py-2.5 px-4">Track</th>
                  <th className="py-2.5 px-3">Attempts</th>
                  <th className="py-2.5 px-3">Previous</th>
                  <th className="py-2.5 px-3">Current</th>
                  <th className="py-2.5 px-4 text-right">Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule-subtle">
                {COMPARISON_LABELS.map(([key, label]) => {
                  const row = data.assessmentComparison?.[key] || {};
                  return (
                    <tr key={key}>
                      <td className="py-2.5 px-4 font-medium text-ink">{label}</td>
                      <td className="py-2.5 px-3 font-index text-ink-muted">{row.count || 0}</td>
                      <td className="py-2.5 px-3 font-index text-ink-secondary">{row.previous !== null && row.previous !== undefined ? `${row.previous}%` : '—'}</td>
                      <td className="py-2.5 px-3 font-index text-ink">{row.latest !== null && row.latest !== undefined ? `${row.latest}%` : '—'}</td>
                      <td className={`py-2.5 px-4 text-right font-index ${
                        row.delta === null || row.delta === undefined
                          ? 'text-ink-muted'
                          : row.delta >= 0 ? 'text-verdigris' : 'text-sienna'
                      }`}>
                        {row.delta === null || row.delta === undefined ? '—' : `${row.delta >= 0 ? '+' : ''}${row.delta}%`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Band 5: Interactive Skill Drill-Down (Click weak skill -> evidence, mistakes, exercises) */}
      <section className="py-14 border-b border-rule space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="type-kicker text-amber-text mb-2">03 · Skill-Wise Proficiency &amp; Evidence Drill-Down</p>
            <h2 className="type-section text-ink">Click any skill to inspect its evidence.</h2>
          </div>
          <SegmentedTabs
            layoutId="analytics-skill-filter"
            activeId={skillFilter}
            onChange={setSkillFilter}
            tabs={[
              { id: 'weak', label: `Weaknesses (${data.strengthsAndWeaknesses?.weaknesses?.length || 0})` },
              { id: 'strong', label: `Strengths (${data.strengthsAndWeaknesses?.strengths?.length || 0})` },
              { id: 'all', label: `All (${allSkills.length})` },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 border-y border-rule divide-y divide-rule-subtle">
            {visibleSkills.length === 0 ? (
              <p className="py-8 text-[14px] text-ink-secondary italic font-editorial">
                No skills in this group yet. Sync a repository or complete an assessment to populate evidence.
              </p>
            ) : (
              visibleSkills.map((sk) => {
                const active = selectedSkill?.name.toLowerCase() === sk.name.toLowerCase();
                return (
                  <button
                    key={sk.name}
                    type="button"
                    onClick={() => setSelectedSkillKey(sk.name.toLowerCase())}
                    className={`w-full text-left py-3.5 px-3 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                      active ? 'bg-amber-wash/55 border-l-2 border-amber' : 'hover:bg-paper-sunken/60'
                    }`}
                  >
                    <div>
                      <p className="text-[14.5px] font-medium text-ink">{sk.name}</p>
                      <p className="font-index text-[10px] uppercase text-ink-muted">
                        {EVIDENCE_LABELS[sk.evidenceState] || sk.evidenceState} · {sk.confidence} confidence
                      </p>
                    </div>
                    <span className="font-index text-[13px] text-ink tabular-nums">{sk.proficiency}%</span>
                  </button>
                );
              })
            )}
          </div>

          <aside className="lg:col-span-6 border border-rule bg-paper-elevated p-6 space-y-5">
            {!selectedSkill ? (
              <p className="font-editorial italic text-[18px] text-ink-muted">Select a skill on the left to inspect evidence and recommended exercises.</p>
            ) : (
              <>
                <div className="flex items-baseline justify-between gap-4 border-b border-rule pb-4">
                  <div>
                    <p className="font-index text-[10px] uppercase text-amber-text mb-1">
                      {EVIDENCE_LABELS[selectedSkill.evidenceState]} · {selectedSkill.confidence} confidence
                    </p>
                    <h3 className="font-editorial text-[26px] text-ink leading-tight">{selectedSkill.name}</h3>
                  </div>
                  <p className="font-editorial text-[30px] text-ink tabular-nums">{selectedSkill.proficiency}%</p>
                </div>

                <div>
                  <p className="type-kicker text-ink-muted mb-2">Supporting Evidence</p>
                  <ul className="space-y-1 text-[13.5px] text-ink-secondary">
                    {(selectedSkill.sources || []).map((s, i) => <li key={i}>• {s}</li>)}
                  </ul>
                </div>

                {(selectedSkill.weaknesses?.length > 0 || selectedSkill.relatedMistakes?.length > 0) && (
                  <div className="border-l-2 border-sienna pl-4 space-y-1">
                    <p className="font-index text-[10px] uppercase text-sienna">Related Mistakes &amp; Gaps</p>
                    {selectedSkill.weaknesses.map((w, i) => (
                      <p key={`w-${i}`} className="text-[13px] text-ink-secondary">• {w}</p>
                    ))}
                    {selectedSkill.relatedMistakes.map((m, i) => (
                      <p key={`m-${i}`} className="text-[13px] text-ink">• {m.label} ({m.count}×)</p>
                    ))}
                  </div>
                )}

                <div className="pt-2 flex flex-wrap gap-2.5">
                  {(selectedSkill.exercises || []).map((ex, i) => (
                    <Link
                      key={i}
                      to={ex.path}
                      className="inline-flex items-center gap-1.5 border border-rule bg-paper px-3 py-1.5 text-[12.5px] text-ink hover:border-amber transition-colors"
                    >
                      <span>{ex.label}</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  ))}
                </div>
              </>
            )}
          </aside>
        </div>
      </section>

      {/* Band 6: Track Histories & Recurring Mistake Detection */}
      <section className="py-14 border-b border-rule grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="type-kicker text-amber-text mb-2">04 · Evaluation History by Track</p>
              <h2 className="type-section text-ink">Knowledge, DSA, Dev &amp; System Design.</h2>
            </div>
            <SegmentedTabs
              layoutId="analytics-history-tab"
              activeId={historyTab}
              onChange={setHistoryTab}
              tabs={[
                { id: 'knowledge', label: `Knowledge (${data.knowledgeHistory?.length || 0})` },
                { id: 'dsa', label: `DSA (${data.dsaHistory?.length || 0})` },
                { id: 'dev', label: `Dev & Projects (${data.developmentHistory?.length || 0})` },
                { id: 'design', label: `System Design (${data.systemDesignHistory?.length || 0})` },
              ]}
            />
          </div>

          <div className="border-y border-rule divide-y divide-rule-subtle">
            {historyTab === 'knowledge' && (data.knowledgeHistory?.length ? data.knowledgeHistory.map((h, i) => (
              <div key={h.id || i} className="py-3.5 flex flex-wrap justify-between gap-3 text-[13.5px]">
                <div>
                  <p className="font-medium text-ink">{h.title} <span className="font-index text-[10px] uppercase text-ink-muted ml-1.5">{h.difficulty}</span></p>
                  <p className="text-[12px] text-ink-muted">{formatDate(h.completedAt)} · {h.aiSource}</p>
                </div>
                <span className="font-index text-verdigris">{h.score}/{h.total} ({h.percent}%)</span>
              </div>
            )) : <p className="py-8 font-editorial italic text-ink-muted">No knowledge assessments logged yet.</p>)}

            {historyTab === 'dsa' && (data.dsaHistory?.length ? data.dsaHistory.map((h, i) => (
              <div key={h.id || i} className="py-3.5 flex flex-wrap justify-between gap-3 text-[13.5px]">
                <div>
                  <p className="font-medium text-ink">{h.title} <span className="font-index text-[10px] uppercase text-ink-muted ml-1.5">{h.difficulty}</span></p>
                  <p className="text-[12px] text-ink-muted">{formatDate(h.completedAt)}{h.estimatedTime ? ` · ${h.estimatedTime} time, ${h.estimatedSpace} space` : ''}</p>
                </div>
                <span className="font-index text-amber-text">{h.score}/{h.total} ({h.percent}%)</span>
              </div>
            )) : <p className="py-8 font-editorial italic text-ink-muted">No DSA evaluations logged yet.</p>)}

            {historyTab === 'dev' && (data.developmentHistory?.length ? data.developmentHistory.map((h, i) => (
              <div key={h.id || i} className="py-3.5 flex flex-wrap justify-between gap-3 text-[13.5px]">
                <div>
                  <p className="font-medium text-ink">
                    {h.title}
                    <span className="font-index text-[10px] uppercase text-ink-muted ml-2">
                      {h.kind === 'project' ? `Project · Iter ${h.iteration}` : h.difficulty}
                    </span>
                  </p>
                  <p className="text-[12px] text-ink-muted">{formatDate(h.completedAt)}</p>
                </div>
                <span className="font-index text-verdigris">{h.percent}%</span>
              </div>
            )) : <p className="py-8 font-editorial italic text-ink-muted">No practical development or project evaluations logged yet.</p>)}

            {historyTab === 'design' && (data.systemDesignHistory?.length ? data.systemDesignHistory.map((h, i) => (
              <div key={h.id || i} className="py-3.5 flex flex-wrap justify-between gap-3 text-[13.5px]">
                <div>
                  <p className="font-medium text-ink">{h.title}</p>
                  <p className="text-[12px] text-ink-muted">{formatDate(h.completedAt)} · {h.coveredCount}/14 domains · {h.aiSource}</p>
                </div>
                <span className="font-index text-amber-text">{h.overallScore}%</span>
              </div>
            )) : <p className="py-8 font-editorial italic text-ink-muted">No system design attempts logged yet.</p>)}
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-4">
          <p className="type-kicker text-sienna">Recurring Mistake Detection</p>
          {data.recurringMistakes?.length > 0 ? (
            <ul className="border border-rule bg-paper-elevated divide-y divide-rule-subtle">
              {data.recurringMistakes.slice(0, 7).map((m, i) => (
                <li key={i} className="p-3.5 flex items-start justify-between gap-3 text-[13px]">
                  <span className="text-ink leading-snug">{m.label}</span>
                  <span className={`font-index text-[11px] shrink-0 px-1.5 py-0.5 border ${
                    m.count >= 2 ? 'border-sienna text-sienna bg-sienna/5' : 'border-rule text-ink-muted'
                  }`}>
                    {m.count}×
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border border-rule-subtle bg-paper-sunken/50 p-5 text-[13.5px] text-ink-secondary">
              No repeated mistakes flagged yet. As assessments accumulate, recurring gaps surface here automatically.
            </p>
          )}
        </aside>
      </section>

      {/* Band 7: GitHub Evidence, Learning Vault Activity, Career Readiness & Certifications */}
      <section className="py-14 border-b border-rule grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-6 space-y-8">
          <div>
            <p className="type-kicker text-amber-text mb-2">05 · GitHub Project Evidence</p>
            <p className="text-[14px] text-ink-secondary mb-3">
              {gh.repoCount || 0} analyzed repositor{gh.repoCount === 1 ? 'y' : 'ies'} · {gh.evidenceCount || 0} code evidence item{gh.evidenceCount === 1 ? '' : 's'}
              {gh.detectedLanguages?.length > 0 ? ` · ${gh.detectedLanguages.slice(0, 5).join(', ')}` : ''}
            </p>
            {gh.repositories?.length > 0 ? (
              <ul className="border-t border-rule divide-y divide-rule-subtle text-[13.5px]">
                {gh.repositories.map((r) => (
                  <li key={r.repoFullName} className="py-2.5 flex justify-between gap-2">
                    <span className="text-ink font-medium">{r.repoFullName}</span>
                    <span className="font-index text-[11px] text-ink-muted">{r.evidenceCount} items</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Link to="/profile" className="text-[13.5px] text-amber-text hover:underline inline-flex items-center gap-1">
                Connect &amp; analyze a repository <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          <div className="border-t border-rule pt-7">
            <p className="type-kicker text-amber-text mb-2">06 · Learning Vault Activity</p>
            <p className="text-[14px] text-ink-secondary mb-3">
              {vault.documentCount || 0} document{vault.documentCount === 1 ? '' : 's'} · {vault.totalChunks || 0} chunks · {vault.collections?.length || 0} collection{vault.collections?.length === 1 ? '' : 's'}
              {vault.lexicalOnlyCount > 0 ? ` (${vault.lexicalOnlyCount} lexical fallback)` : ''}
            </p>
            {vault.recentDocuments?.length > 0 ? (
              <ul className="border-t border-rule divide-y divide-rule-subtle text-[13.5px]">
                {vault.recentDocuments.map((d) => (
                  <li key={d.id} className="py-2.5 flex justify-between gap-2">
                    <span className="text-ink">{d.title}</span>
                    <span className="font-index text-[11px] text-ink-muted">{d.collectionName} · {d.chunkCount} chunks</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Link to="/learn" className="text-[13.5px] text-amber-text hover:underline inline-flex items-center gap-1">
                Upload study notes to Vault <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-8">
          <div>
            <p className="type-kicker text-amber-text mb-2">07 · Career Readiness ({readiness.targetTitle})</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-rule py-4 text-[12px]">
              <div><span className="block font-index text-[10px] text-ink-muted uppercase">Known</span><span className="font-editorial text-[24px] text-ink">{readiness.alreadyKnowsCount || 0}</span></div>
              <div><span className="block font-index text-[10px] text-ink-muted uppercase">Indep. Build</span><span className="font-editorial text-[24px] text-verdigris">{readiness.independentlyBuildsCount || 0}</span></div>
              <div><span className="block font-index text-[10px] text-ink-muted uppercase">Weak</span><span className="font-editorial text-[24px] text-amber-text">{readiness.weakFundamentalsCount || 0}</span></div>
              <div><span className="block font-index text-[10px] text-ink-muted uppercase">Missing</span><span className="font-editorial text-[24px] text-sienna">{readiness.missingSkillsCount || 0}</span></div>
            </div>
            {readiness.prioritizedRoadmap?.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-[13.5px] text-ink-secondary">
                {readiness.prioritizedRoadmap.map((step) => (
                  <li key={step.order}><span className="font-index text-[11px] text-amber-text mr-2">0{step.order}</span>{step.action}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-rule pt-7">
            <p className="type-kicker text-amber-text mb-2">08 · Completed Goals &amp; Certifications</p>
            <p className="text-[13.5px] text-ink-secondary mb-3">
              {goals.completedDestinations}/{goals.totalDestinations} destinations · {goals.completedLearningItems} studio items · {goals.certifications?.length || 0} saved certification(s)
            </p>
            <ul className="space-y-2 text-[13px]">
              {(readiness.certifications || []).slice(0, 3).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-2 border-b border-rule-subtle pb-2">
                  <span className={c.completed ? 'text-verdigris font-medium' : 'text-ink'}>
                    {c.completed ? '✓ ' : ''}{c.title}
                  </span>
                  <a href={c.officialUrl} target="_blank" rel="noopener noreferrer" className="text-ink-muted hover:text-ink shrink-0">
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Band 8: Personalised Next Actions + Roadmap Breakdown + Growth Timeline */}
      <section className="py-14 border-b border-rule grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-4">
          <p className="type-kicker text-amber-text">09 · Personalised Next Actions</p>
          <ul className="divide-y divide-rule-subtle border-y border-rule">
            {(data.nextActions || []).map((act, i) => (
              <li key={i} className="py-4 space-y-1.5">
                <p className="font-medium text-ink text-[15px]">{act.title}</p>
                <p className="text-[13px] text-ink-secondary">{act.reason}</p>
                <Link to={act.path} className="inline-flex items-center gap-1 font-index text-[10.5px] uppercase text-amber-text hover:underline pt-1">
                  <span>{act.actionLabel}</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <p className="type-kicker text-amber-text">Roadmap Completion by Destination</p>
          <div className="space-y-4">
            {(data.destinationBreakdown || []).map((d) => (
              <div key={d.id}>
                <div className="flex justify-between text-[13.5px] mb-1">
                  <span className="text-ink font-medium">
                    <span className="font-index text-[11px] text-ink-muted mr-2">0{d.order}</span>
                    {d.title}
                  </span>
                  <span className={`font-index text-[11.5px] ${d.percent === 100 ? 'text-verdigris' : 'text-ink-muted'}`}>{d.percent}%</span>
                </div>
                <div className="relative h-3 flex items-center" aria-hidden="true">
                  <div className="absolute inset-x-0 h-px bg-rule" />
                  {d.percent > 0 && (
                    <>
                      <div className={`absolute left-0 h-[3px] ${d.status === 'completed' ? 'bg-verdigris' : d.status === 'current' ? 'bg-amber' : 'bg-ink-muted'}`} style={{ width: `${d.percent}%` }} />
                      <span className={`absolute h-2 w-2 -ml-1 rounded-full ${d.status === 'completed' ? 'bg-verdigris' : 'bg-amber'}`} style={{ left: `${d.percent}%` }} />
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14">
        <p className="type-kicker text-amber-text mb-3">10 · Skill Progression Timeline</p>
        <h2 className="type-section text-ink mb-8">Proficiency shifts over time.</h2>
        <GrowthTimeline growthHistory={data.skillGrowth} />
      </section>
    </AppShell>
  );
}
