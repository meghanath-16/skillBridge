import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Plus, Minus } from 'lucide-react';
import { SectionKicker } from '../ui/Interactive';
import { PaperReveal, EDITORIAL_EASE } from '../ui/MotionPrimitives';

const JOURNAL_ITEMS = [
  {
    date: 'PHASE 03',
    kind: 'milestone',
    title: 'Milestone stamped — Cohort Framing',
    body: 'Moved from passive reading to shipping a reproducible retention analysis artifact.',
  },
  {
    date: 'PHASE 02',
    kind: 'delta',
    title: 'Reasoning check calibrated',
    body: 'Self-assessment verified against realistic diagnostic trade-offs.',
    from: 'Assumed',
    to: 'Verified',
  },
  {
    date: 'PHASE 01',
    kind: 'quote',
    title: 'Margin reflection saved',
    quote: '“Separating individual user grain from blended averages finally made retention click.”',
  },
];

const CAREERS = [
  {
    id: 'pa',
    tier: 'Shortest bridge',
    title: 'Product Analyst',
    cadence: 'Focused conceptual bridge',
    carried: ['Relational SQL', 'Problem Framing', 'Data Hygiene'],
    missing: ['Window Sequences', 'Experimentation Design'],
    day: 'Check whether an onboarding change shifted cohort retention, sit alongside product and design to frame guardrail metrics, and author clear decision memos.',
  },
  {
    id: 'go',
    tier: 'Adjacent pivot',
    title: 'Growth Operations',
    cadence: 'Lightweight systems shift',
    carried: ['Process Clarity', 'Cohort Reading', 'Stakeholder Writing'],
    missing: ['Funnel Telemetry QA', 'Attribution Basics'],
    day: 'Keep event instrumentation trustworthy across releases, surface friction points inside lifecycle flows, and translate data signals into calm weekly experiments.',
  },
  {
    id: 'ae',
    tier: 'Deeper build',
    title: 'Analytics Engineer',
    cadence: 'Longer technical arc',
    carried: ['SQL Grain Discipline', 'Quality Checks'],
    missing: ['Semantic Modeling', 'Transformation CI', 'Schema Contracts'],
    day: 'Architect clean transformation layers between raw events and shared dashboards so every team reasons from one dependable definition.',
  },
];

export function ProveProgressSection() {
  const [confidence, setConfidence] = useState('certain');
  const [accurate, setAccurate] = useState(true);

  const activeBucket =
    accurate && confidence === 'certain'
      ? 'solid'
      : accurate && confidence === 'tentative'
        ? 'fragile'
        : !accurate && confidence === 'certain'
          ? 'blind'
          : 'known';

  const quadrants = [
    { id: 'solid', title: 'Solid & Certain', desc: 'Trustworthy judgment ready for real work.', tone: 'border-verdigris bg-verdigris-wash text-verdigris' },
    { id: 'fragile', title: 'Fragile Correct', desc: 'Right instinct — one brief practice locks it in.', tone: 'border-sage bg-sage-wash text-sage' },
    { id: 'blind', title: 'Blind Spot', desc: 'Confidence outpaced evidence — highest-value bridge.', tone: 'border-sienna bg-sienna-wash text-sienna' },
    { id: 'known', title: 'Known Gap', desc: 'Honest self-awareness makes closing this fast.', tone: 'border-amber bg-amber-wash text-amber-text' },
  ];

  return (
    <section
      id="progress"
      className="bg-paper py-24 md:py-32 border-b border-rule scroll-mt-16"
    >
      <div className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-16 items-start">
          {/* Left: Vertical Archival Journal Spine */}
          <PaperReveal className="lg:col-span-6">
            <SectionKicker index="05" label="Prove your progress" className="mb-6" />
            <h2 className="type-display text-ink mb-6">
              Proof that quietly compounds — <span className="italic">never</span> empty streaks.
            </h2>
            <p className="type-body text-ink-secondary mb-12 max-w-[50ch]">
              SkillBridge keeps a clean archival ledger of what you completed, how your judgment shifted, and the artifacts you can bring straight into conversations with mentors or hiring teams.
            </p>

            <ol className="space-y-0">
              {JOURNAL_ITEMS.map((entry, idx) => (
                <li key={entry.title} className="grid grid-cols-[74px_26px_1fr] gap-x-4">
                  <span className="font-index text-[10.5px] uppercase text-ink-muted pt-1.5 text-right">
                    {entry.date}
                  </span>
                  <div className="flex flex-col items-center">
                    <span
                      className={`h-3 w-3 rounded-full shrink-0 mt-1.5 ${
                        entry.kind === 'milestone'
                          ? 'bg-verdigris'
                          : entry.kind === 'delta'
                            ? 'bg-amber'
                            : 'border border-ink bg-paper'
                      }`}
                      aria-hidden="true"
                    />
                    {idx < JOURNAL_ITEMS.length - 1 && (
                      <span className="w-px flex-1 bg-rule my-1.5" aria-hidden="true" />
                    )}
                  </div>
                  <div className="pb-9">
                    <h3 className="font-editorial text-[22px] text-ink leading-snug mb-1.5">
                      {entry.title}
                    </h3>
                    {entry.body && (
                      <p className="text-[14.5px] leading-relaxed text-ink-secondary">
                        {entry.body}
                      </p>
                    )}
                    {entry.from && entry.to && (
                      <div className="mt-3 inline-flex items-center gap-3 border border-rule bg-paper-sunken px-3 py-1.5 font-index text-[11px]">
                        <span className="text-ink-muted">{entry.from}</span>
                        <span className="text-amber-text" aria-hidden="true">───&gt;</span>
                        <span className="text-verdigris font-medium">{entry.to}</span>
                      </div>
                    )}
                    {entry.quote && (
                      <blockquote className="mt-2 border-l-2 border-amber pl-4 font-editorial italic text-[19px] text-ink">
                        {entry.quote}
                      </blockquote>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </PaperReveal>

          {/* Right: Interactive Confidence Calibration Specimen */}
          <PaperReveal delay={0.12} className="lg:col-span-6 lg:pt-20">
            <div className="border border-rule bg-paper-elevated p-6 sm:p-8">
              <p className="type-kicker text-ink-muted mb-2">Interactive Model</p>
              <h3 className="font-editorial text-[25px] text-ink mb-2">
                Confidence calibration replaces pass/fail stress.
              </h3>
              <p className="text-[14px] text-ink-secondary mb-7">
                Test both controls below to see how SkillBridge turns self-awareness into clearer next steps.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-7 mb-7 border-b border-rule-subtle">
                <div>
                  <p className="type-kicker text-ink-muted mb-2.5">Your confidence</p>
                  <div className="flex gap-2">
                    {[
                      { id: 'tentative', label: 'Tentative' },
                      { id: 'certain', label: 'Certain' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setConfidence(opt.id)}
                        aria-pressed={confidence === opt.id}
                        className={`flex-1 py-2 px-3 text-[12px] font-index border rounded-[2px] cursor-pointer transition-colors ${
                          confidence === opt.id
                            ? 'border-ink bg-ink text-paper'
                            : 'border-rule text-ink-secondary hover:border-ink'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="type-kicker text-ink-muted mb-2.5">Scenario reasoning</p>
                  <div className="flex gap-2">
                    {[
                      { val: true, label: 'Accurate' },
                      { val: false, label: 'Needs work' },
                    ].map((opt) => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => setAccurate(opt.val)}
                        aria-pressed={accurate === opt.val}
                        className={`flex-1 py-2 px-3 text-[12px] font-index border rounded-[2px] cursor-pointer transition-colors ${
                          accurate === opt.val
                            ? 'border-ink bg-ink text-paper'
                            : 'border-rule text-ink-secondary hover:border-ink'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {quadrants.map((q) => {
                  const active = q.id === activeBucket;
                  return (
                    <div
                      key={q.id}
                      className={`p-4 border transition-all duration-250 ${
                        active ? `${q.tone} opacity-100` : 'border-rule-subtle bg-transparent opacity-45'
                      }`}
                    >
                      <p className="font-index text-[11px] uppercase mb-1">{q.title}</p>
                      <p className="text-[13px] leading-snug text-ink">{q.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </PaperReveal>
        </div>
      </div>
    </section>
  );
}

export function CareerOpportunitiesSection({ onDiscover }) {
  const [expandedId, setExpandedId] = useState('pa');

  return (
    <section
      id="opportunities"
      className="bg-paper-sunken/70 py-24 md:py-32 border-b border-rule scroll-mt-16"
    >
      <div className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-12 border-b border-rule">
          <div className="max-w-[600px]">
            <SectionKicker index="06" label="Explore career opportunities" className="mb-5" />
            <h2 className="type-display text-ink">
              Compare horizons by real bridge distance.
            </h2>
          </div>
          <p className="text-[14.5px] leading-relaxed text-ink-secondary max-w-[38ch]">
            Illustrative comparison showing how roles differ by what transfers immediately versus what you still need to build — never arbitrary match percentages.
          </p>
        </div>

        {/* Open 3-Column Broadsheet Matrix (Hairlines Only — Zero Repeated Cards) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 border-b border-rule">
          {CAREERS.map((role, idx) => {
            const open = expandedId === role.id;
            return (
              <PaperReveal
                key={role.id}
                delay={idx * 0.08}
                className={`py-10 flex flex-col justify-between gap-8 ${
                  idx > 0 ? 'lg:border-l border-rule lg:pl-10' : ''
                } ${idx < 2 ? 'lg:pr-10 border-b lg:border-b-0 border-rule' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <span className="type-kicker text-amber-text">{role.tier}</span>
                    <span className="font-index text-[10.5px] uppercase text-ink-muted">
                      {role.cadence}
                    </span>
                  </div>

                  <h3 className="font-editorial text-[31px] leading-[1.1] text-ink mb-7">
                    {role.title}
                  </h3>

                  <div className="border-t border-rule-subtle pt-5 mb-5">
                    <p className="type-kicker text-verdigris mb-2.5">Transferred strengths</p>
                    <p className="text-[14.5px] leading-relaxed text-ink">
                      {role.carried.join(' · ')}
                    </p>
                  </div>

                  <div className="border-t border-rule-subtle pt-5 mb-6">
                    <p className="type-kicker text-sienna mb-2.5">Bridges to cross</p>
                    <ul className="space-y-1.5 text-[14.5px] text-ink-secondary">
                      {role.missing.map((m) => (
                        <li key={m} className="flex items-center gap-2.5">
                          <span className="w-2.5 border-t border-dashed border-sienna shrink-0" aria-hidden="true" />
                          <span>{m}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedId(open ? null : role.id)}
                    aria-expanded={open}
                    className="inline-flex items-center gap-2 text-[13px] font-index uppercase text-ink-muted hover:text-ink transition-colors cursor-pointer"
                  >
                    {open ? <Minus className="h-3.5 w-3.5" strokeWidth={1.4} /> : <Plus className="h-3.5 w-3.5" strokeWidth={1.4} />}
                    <span>A typical day</span>
                  </button>

                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.p
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                        className="overflow-hidden mt-3 text-[14px] leading-relaxed text-ink-secondary"
                      >
                        {role.day}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  onClick={onDiscover}
                  className="link-ink self-start text-[14px] font-medium text-ink"
                >
                  <span>Preview this path</span>
                  <ArrowRight className="h-3.5 w-3.5 link-arrow" strokeWidth={1.5} />
                </button>
              </PaperReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
