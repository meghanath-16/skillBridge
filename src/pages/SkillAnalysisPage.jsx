import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { SectionKicker, SegmentedTabs } from '../components/ui/Interactive';
import { EditorialEmptyState, EditorialErrorState, EditorialLoading } from '../components/ui/States';
import { fetchSkillIntelligence } from '../services/skillCareerApi';

const STATE_META = {
  detected: { label: 'Detected', cls: 'border-rule text-ink-muted bg-paper-sunken' },
  implemented: { label: 'Implemented', cls: 'border-sage text-sage bg-sage-wash' },
  comprehension_verified: { label: 'Comprehension verified', cls: 'border-amber text-amber-text bg-amber-wash' },
  assessment_verified: { label: 'Assessment verified', cls: 'border-verdigris text-verdigris bg-verdigris-wash' },
  independently_demonstrated: { label: 'Independently demonstrated', cls: 'border-ink bg-ink text-paper' },
};

const DIM_LABELS = [
  ['knowledge', 'Knowledge'],
  ['problemSolving', 'Problem-Solving'],
  ['practicalImplementation', 'Practical Implementation'],
  ['debugging', 'Debugging'],
  ['architecture', 'Architecture'],
];

export function SkillAnalysisPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const load = () => {
    setLoading(true);
    setError('');
    fetchSkillIntelligence()
      .then((res) => setData(res))
      .catch((err) => {
        if (err.message?.includes('onboarding')) setData(null);
        else setError(err.message);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <AppShell>
        <EditorialLoading label="Compiling 5-state skill intelligence…" />
      </AppShell>
    );
  }
  if (error) {
    return (
      <AppShell>
        <EditorialErrorState message={error} onRetry={load} />
      </AppShell>
    );
  }
  if (!data) {
    return (
      <AppShell>
        <EditorialEmptyState
          kicker="Skill Intelligence"
          title="No skill evidence compiled yet."
          body="Complete onboarding and connect the SkillBridge server to track detected, implemented, comprehension-verified, assessment-verified, and independently demonstrated skills."
          ctaLabel="Begin onboarding"
          ctaTo="/onboarding"
        />
      </AppShell>
    );
  }

  const filteredSkills =
    filter === 'all'
      ? data.skills
      : data.skills.filter((s) => s.evidenceState === filter);

  const skillNameSet = new Set(data.skills.map((s) => s.name.toLowerCase()));

  return (
    <AppShell persistedIn="mongodb" userName={data.userName}>
      {/* Header */}
      <section className="pt-12 pb-10 border-b border-rule">
        <SectionKicker index="Skill Intelligence" label="5-State Evidence Model" className="mb-4" />
        <h1 className="type-display text-ink max-w-[22ch] mb-4">
          Five dimensions, never one arbitrary score.
        </h1>
        <p className="type-body-lg text-ink-secondary max-w-[62ch]">
          Every capability tracks real evidence, evaluation confidence, weaknesses, and improvement deltas toward <strong className="text-ink font-medium">{data.targetCareer || 'your target role'}</strong>.
        </p>
      </section>

      {/* Separate 5-Dimension Visualisations */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border-b border-rule divide-y sm:divide-y-0 sm:divide-x divide-rule">
        {DIM_LABELS.map(([key, label]) => {
          const val = data.dimensions?.[key];
          return (
            <div key={key} className="py-7 sm:px-5 first:sm:pl-0 last:sm:pr-0">
              <p className="type-kicker text-ink-muted mb-2">{label}</p>
              <p className={`font-editorial text-[34px] leading-none tabular-nums mb-3 ${val === null ? 'text-ink-muted' : val >= 75 ? 'text-verdigris' : 'text-amber-text'}`}>
                {val === null ? '—' : `${val}%`}
              </p>
              <div className="relative h-2.5 flex items-center" aria-hidden="true">
                <div className="absolute left-0 right-0 h-px bg-rule" />
                {val !== null && (
                  <>
                    <div className={`absolute left-0 h-[3px] ${val >= 75 ? 'bg-verdigris' : 'bg-amber'}`} style={{ width: `${val}%` }} />
                    <span className={`absolute h-2 w-2 -ml-1 rounded-full ${val >= 75 ? 'bg-verdigris' : 'bg-amber'}`} style={{ left: `${val}%` }} />
                  </>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* 5-State Skill Evidence Filter & Detailed Rows */}
      <section className="py-14 border-b border-rule space-y-8">
        <div className="overflow-x-auto">
          <SegmentedTabs
            layoutId="si-state-filter"
            activeId={filter}
            onChange={setFilter}
            tabs={[
              { id: 'all', label: `All (${data.skills.length})` },
              { id: 'detected', label: `Detected (${data.stateCounts.detected || 0})` },
              { id: 'implemented', label: `Implemented (${data.stateCounts.implemented || 0})` },
              { id: 'comprehension_verified', label: `Comprehension (${data.stateCounts.comprehension_verified || 0})` },
              { id: 'assessment_verified', label: `Assessment (${data.stateCounts.assessment_verified || 0})` },
              { id: 'independently_demonstrated', label: `Independent (${data.stateCounts.independently_demonstrated || 0})` },
            ]}
          />
        </div>

        <div className="border-t border-rule divide-y divide-rule-subtle">
          {filteredSkills.length > 0 ? filteredSkills.map((sk) => {
            const st = STATE_META[sk.evidenceState] || STATE_META.detected;
            return (
              <article key={sk.name} className="py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-3">
                  <h2 className="font-editorial text-[23px] text-ink leading-tight mb-2">{sk.name}</h2>
                  <span className={`inline-block font-index text-[9.5px] uppercase px-2 py-0.5 border ${st.cls}`}>
                    {st.label}
                  </span>
                </div>

                <div className="lg:col-span-6 space-y-2.5 text-[13.5px]">
                  <div className="flex flex-wrap gap-x-6 gap-y-1 font-index text-[11px] uppercase text-ink-secondary">
                    <span>Proficiency: <strong className="text-ink">{sk.proficiency}%</strong></span>
                    <span>Confidence: <strong className={sk.confidence === 'high' ? 'text-verdigris' : 'text-amber-text'}>{sk.confidence}</strong></span>
                    <span>Assessment: <strong className="text-ink">{sk.assessmentPerformance !== null ? `${sk.assessmentPerformance}%` : 'Pending'}</strong></span>
                    {sk.improvementDelta > 0 && (
                      <span className="text-verdigris">+{sk.improvementDelta} pts growth</span>
                    )}
                  </div>
                  <p className="text-ink-secondary">
                    <span className="font-index text-[10px] uppercase text-ink-muted mr-2">Evidence</span>
                    {sk.sources.join(' · ') || 'No sources yet'}
                  </p>
                  {sk.weaknesses?.length > 0 && (
                    <p className="text-sienna">
                      <span className="font-index text-[10px] uppercase mr-2">Weakness</span>
                      {sk.weaknesses.join('; ')}
                    </p>
                  )}
                </div>

                <div className="lg:col-span-3 lg:text-right">
                  <Link
                    to={sk.recommendedAction?.path || '/assess'}
                    className="link-ink text-[13.5px] font-medium text-amber-text hover:text-ink"
                  >
                    <span>{sk.recommendedAction?.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 link-arrow" strokeWidth={1.5} />
                  </Link>
                </div>
              </article>
            );
          }) : (
            <p className="py-10 font-editorial italic text-[18px] text-ink-muted">
              No skills recorded in this state yet.
            </p>
          )}
        </div>
      </section>

      {/* Prerequisite Skill Relationship Graph (SVG) */}
      <section className="py-14">
        <SectionKicker index="Relationship Graph" label="Prerequisite Dependencies" className="mb-4" />
        <h2 className="type-section text-ink mb-6">How foundational concepts unlock mastery.</h2>

        <div className="border border-rule bg-paper-elevated p-5 overflow-x-auto">
          <svg
            viewBox="0 0 740 385"
            className="w-full min-w-[620px] h-auto block"
            fill="none"
            role="img"
            aria-label="Prerequisite relationship graph across JavaScript, React, Backend, and Database tracks"
          >
            <defs>
              <marker id="prereq-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-rule)" />
              </marker>
            </defs>

            {(data.prerequisiteChains || []).map((chain) => {
              const map = new Map(chain.nodes.map((n) => [n.id, n]));
              return (
                <g key={chain.id}>
                  <text x="16" y={chain.nodes[0].y - 30} fontSize="10" fontFamily="var(--font-mono)" fill="var(--color-ink-muted)">
                    {chain.domain.toUpperCase()}
                  </text>
                  {chain.edges.map(([aId, bId]) => {
                    const a = map.get(aId);
                    const b = map.get(bId);
                    return (
                      <line
                        key={`${aId}-${bId}`}
                        x1={a.x + 62}
                        y1={a.y}
                        x2={b.x - 66}
                        y2={b.y}
                        stroke="var(--color-rule)"
                        strokeWidth="1.3"
                        markerEnd="url(#prereq-arrow)"
                      />
                    );
                  })}
                  {chain.nodes.map((node) => {
                    const matched = skillNameSet.has(node.label.toLowerCase()) ||
                      Array.from(skillNameSet).some((s) => s.includes(node.label.toLowerCase().split(' ')[0]));
                    return (
                      <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                        <rect
                          x="-60"
                          y="-16"
                          width="120"
                          height="32"
                          fill={matched ? 'var(--color-verdigris-wash)' : 'var(--color-paper)'}
                          stroke={matched ? 'var(--color-verdigris)' : 'var(--color-rule)'}
                          strokeWidth="1.2"
                        />
                        <text
                          textAnchor="middle"
                          dy="4"
                          fontSize="10.5"
                          fontWeight="500"
                          fontFamily="var(--font-sans)"
                          fill={matched ? 'var(--color-verdigris)' : 'var(--color-ink)'}
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
      </section>
    </AppShell>
  );
}
