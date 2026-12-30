import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { SectionKicker, SegmentedTabs, StatusMark } from '../ui/Interactive';
import { PaperReveal, DRAW_EASE } from '../ui/MotionPrimitives';

const CAPABILITY_ROWS = [
  {
    id: 'sql',
    name: 'SQL & Data Grain',
    status: 'verified',
    floor: 56,
    current: 80,
    targetMin: 70,
    targetMax: 90,
    proof: 'Grounded in scenario check & project artifact',
  },
  {
    id: 'cohort',
    name: 'Cohort & Retention Framing',
    status: 'verified',
    floor: 48,
    current: 73,
    targetMin: 66,
    targetMax: 86,
    proof: 'Demonstrated across applied case work',
  },
  {
    id: 'window',
    name: 'Window Functions & Sequences',
    status: 'developing',
    floor: 26,
    current: 45,
    targetMin: 64,
    targetMax: 84,
    proof: 'Active bridge — focused lesson queued',
  },
  {
    id: 'writing',
    name: 'Decision & Narrative Writing',
    status: 'developing',
    floor: 40,
    current: 58,
    targetMin: 66,
    targetMax: 84,
    proof: 'Self-reported draft — ready for calibration',
  },
  {
    id: 'exp',
    name: 'Experimentation Design',
    status: 'unverified',
    floor: 0,
    current: 0,
    targetMin: 62,
    targetMax: 82,
    proof: 'Honesty first — unverified until checked',
  },
];

const CONSTELLATION_NODES = [
  { id: 'sql', label: 'SQL & Grain', x: 110, y: 175, state: 'verified', note: 'Solid anchor supporting every analytical branch downstream.' },
  { id: 'qa', label: 'Data Hygiene', x: 145, y: 315, state: 'verified', note: 'Null checks and timestamp sanity prevent misleading curves.' },
  { id: 'win', label: 'Window Functions', x: 325, y: 115, state: 'gap', note: 'Single root gap unlocking both retention sequences and experiment slicing.' },
  { id: 'coh', label: 'Cohort Framing', x: 340, y: 265, state: 'verified', note: 'Separates real return behavior from blend-rate distortion.' },
  { id: 'tree', label: 'Metric Trees', x: 525, y: 215, state: 'developing', note: 'Links everyday product work directly to outcome levers.' },
  { id: 'exp', label: 'Experimentation', x: 645, y: 115, state: 'gap', note: 'High-leverage bridge across Product Analyst & Growth roles.' },
  { id: 'dbt', label: 'Data Modeling', x: 645, y: 310, state: 'optional', note: 'Required mainly if steering toward Analytics Engineering.' },
];

const CONSTELLATION_EDGES = [
  ['sql', 'win'],
  ['sql', 'coh'],
  ['qa', 'coh'],
  ['qa', 'dbt'],
  ['win', 'exp'],
  ['win', 'dbt'],
  ['coh', 'tree'],
  ['tree', 'exp'],
];

export function CapabilitiesSection() {
  const [filter, setFilter] = useState('all');
  const rows = useMemo(
    () => (filter === 'all' ? CAPABILITY_ROWS : CAPABILITY_ROWS.filter((r) => r.status === filter)),
    [filter],
  );

  return (
    <section
      id="capabilities"
      className="bg-paper py-24 md:py-32 border-b border-rule scroll-mt-16"
    >
      <div className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Editorial Left Column */}
          <PaperReveal className="lg:col-span-4">
            <SectionKicker index="02" label="Discover current capabilities" className="mb-6" />
            <h2 className="type-display text-ink mb-6">
              Honest visibility before ambition.
            </h2>
            <p className="type-body text-ink-secondary mb-6">
              No vague percentage gauges. SkillBridge maps every capability onto a transparent target band — clearly separating proven evidence, emerging practice, and ground you haven’t tested yet.
            </p>
            <p className="text-[12.5px] font-editorial italic text-ink-muted border-l border-rule pl-4">
              Illustrative capability survey format — your personal atlas reflects only real work and completed checks.
            </p>
          </PaperReveal>

          {/* Architectural Strata Survey Ledger Right */}
          <PaperReveal delay={0.1} className="lg:col-span-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <SegmentedTabs
                layoutId="capability-filter"
                activeId={filter}
                onChange={setFilter}
                tabs={[
                  { id: 'all', label: 'All capabilities' },
                  { id: 'verified', label: 'Verified' },
                  { id: 'developing', label: 'Active bridges' },
                  { id: 'unverified', label: 'Unverified' },
                ]}
              />
              <span className="type-kicker text-ink-muted hidden sm:inline">
                Orientation → Target band
              </span>
            </div>

            <div className="border-t border-rule">
              {rows.map((row) => (
                <motion.div
                  key={row.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-y-3 gap-x-8 py-5 border-b border-rule-subtle items-center"
                >
                  <div>
                    <p className="text-[15px] font-medium text-ink">{row.name}</p>
                    <StatusMark status={row.status} className="mt-1.5" />
                  </div>

                  <div>
                    <div className="relative h-7 flex items-center" aria-hidden="true">
                      <div className="absolute left-0 right-0 h-px bg-rule" />
                      {/* Target band */}
                      <div
                        className="absolute h-5 border-x border-ink-muted/60 bg-paper-sunken"
                        style={{ left: `${row.targetMin}%`, width: `${row.targetMax - row.targetMin}%` }}
                      />

                      {row.status === 'unverified' ? (
                        <span className="relative z-10 bg-paper px-2.5 py-0.5 font-index text-[10.5px] uppercase text-ink-muted border border-dashed border-ink-muted">
                          ? Unchecked
                        </span>
                      ) : (
                        <>
                          <motion.div
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.85, ease: DRAW_EASE }}
                            className={`absolute h-[3px] origin-left ${
                              row.status === 'verified' ? 'bg-verdigris' : 'bg-amber'
                            }`}
                            style={{ left: `${row.floor}%`, width: `${row.current - row.floor}%` }}
                          />
                          <span
                            className="absolute h-2.5 w-px bg-ink"
                            style={{ left: `${row.floor}%` }}
                          />
                          <span
                            className={`absolute h-3 w-3 -ml-1.5 rounded-full ${
                              row.status === 'verified'
                                ? 'bg-verdigris'
                                : 'bg-amber ring-4 ring-amber-wash'
                            }`}
                            style={{ left: `${row.current}%` }}
                          />
                          {row.current < row.targetMin && (
                            <span
                              className="absolute h-px border-t border-dashed border-sienna"
                              style={{ left: `${row.current}%`, width: `${row.targetMin - row.current}%` }}
                            />
                          )}
                        </>
                      )}
                    </div>
                    <p className="text-[12.5px] text-ink-secondary mt-1.5">{row.proof}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </PaperReveal>
        </div>
      </div>
    </section>
  );
}

export function MissingSkillsSection() {
  const [focusId, setFocusId] = useState('win');

  const nodeMap = useMemo(
    () => new Map(CONSTELLATION_NODES.map((n) => [n.id, n])),
    [],
  );

  const connected = useMemo(() => {
    const s = new Set([focusId]);
    CONSTELLATION_EDGES.forEach(([a, b]) => {
      if (a === focusId || b === focusId) {
        s.add(a);
        s.add(b);
      }
    });
    return s;
  }, [focusId]);

  const focusedNode = nodeMap.get(focusId);

  return (
    <section
      id="missing-skills"
      className="bg-paper-sunken py-24 md:py-32 border-b border-rule scroll-mt-16"
    >
      <div className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Interactive Skill Dependency Constellation Left (Flipped Balance) */}
          <PaperReveal className="lg:col-span-7 order-2 lg:order-1">
            <div className="border border-rule bg-paper-elevated">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule-subtle px-5 py-3.5">
                <span className="type-kicker text-ink-muted">Skill Dependency Map</span>
                <span className="text-[12px] text-ink-secondary">
                  Hover or click a node to trace missing bridges
                </span>
              </div>

              <div className="overflow-x-auto">
                <svg
                  viewBox="0 0 760 390"
                  className="w-full min-w-[560px] h-auto block"
                  fill="none"
                  role="img"
                  aria-label="Interactive skill graph showing which missing skills unlock downstream capabilities"
                >
                  <defs>
                    <marker id="sb-arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-rule)" />
                    </marker>
                    <marker id="sb-arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-amber)" />
                    </marker>
                  </defs>

                  {CONSTELLATION_EDGES.map(([aId, bId]) => {
                    const a = nodeMap.get(aId);
                    const b = nodeMap.get(bId);
                    const hot = aId === focusId || bId === focusId;
                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const d = Math.hypot(dx, dy) || 1;
                    const pad = 26;

                    return (
                      <line
                        key={`${aId}-${bId}`}
                        x1={a.x + (dx / d) * pad}
                        y1={a.y + (dy / d) * pad}
                        x2={b.x - (dx / d) * (pad + 4)}
                        y2={b.y - (dy / d) * (pad + 4)}
                        stroke={hot ? 'var(--color-amber)' : 'var(--color-rule)'}
                        strokeWidth={hot ? 2 : 1.1}
                        opacity={hot ? 1 : 0.35}
                        markerEnd={hot ? 'url(#sb-arrow-amber)' : 'url(#sb-arrow-muted)'}
                        className="transition-all duration-200"
                      />
                    );
                  })}

                  {CONSTELLATION_NODES.map((node) => {
                    const isActive = node.id === focusId;
                    const dimmed = !connected.has(node.id);
                    const fill =
                      node.state === 'verified'
                        ? 'var(--color-verdigris)'
                        : node.state === 'gap'
                          ? 'var(--color-paper-elevated)'
                          : node.state === 'developing'
                            ? 'var(--color-amber)'
                            : 'var(--color-paper-elevated)';
                    const stroke =
                      node.state === 'verified'
                        ? 'var(--color-verdigris)'
                        : node.state === 'gap'
                          ? 'var(--color-sienna)'
                          : node.state === 'developing'
                            ? 'var(--color-amber)'
                            : 'var(--color-ink-muted)';

                    return (
                      <g
                        key={node.id}
                        transform={`translate(${node.x}, ${node.y})`}
                        opacity={dimmed ? 0.3 : 1}
                        className="cursor-pointer transition-opacity duration-200"
                        role="button"
                        tabIndex={0}
                        aria-label={`${node.label}`}
                        onMouseEnter={() => setFocusId(node.id)}
                        onFocus={() => setFocusId(node.id)}
                        onClick={() => setFocusId(node.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setFocusId(node.id);
                          }
                        }}
                      >
                        <circle r="32" fill="transparent" />
                        {isActive && (
                          <circle r="20" stroke="var(--color-amber)" strokeWidth="1.2" opacity="0.65" />
                        )}
                        <circle
                          r="12"
                          fill={fill}
                          stroke={stroke}
                          strokeWidth={node.state === 'gap' ? 2 : 1.5}
                          strokeDasharray={node.state === 'optional' ? '3 3' : undefined}
                        />
                        {node.state === 'gap' && (
                          <circle r="3.2" fill="var(--color-sienna)" />
                        )}
                        <text
                          textAnchor="middle"
                          y="30"
                          fontSize="11.5"
                          fontWeight={isActive ? 600 : 500}
                          fontFamily="var(--font-sans)"
                          fill="var(--color-ink)"
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="border-t border-rule-subtle bg-paper px-5 py-4 flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <span className="font-medium text-ink text-[14px] mr-2.5">{focusedNode?.label}</span>
                  <span className="text-[13px] text-ink-secondary">{focusedNode?.note}</span>
                </div>
                <span className="type-kicker text-sienna shrink-0">
                  {focusedNode?.state === 'gap'
                    ? 'Missing bridge'
                    : focusedNode?.state === 'verified'
                      ? 'Already carried'
                      : focusedNode?.state === 'developing'
                        ? 'In progress'
                        : 'Optional'}
                </span>
              </div>
            </div>
          </PaperReveal>

          {/* Right Narrative Column */}
          <PaperReveal delay={0.12} className="lg:col-span-5 order-1 lg:order-2">
            <SectionKicker index="03" label="Identify missing skills" className="mb-6" />
            <h2 className="type-display text-ink mb-6">
              Find the <span className="italic">one</span> gap holding three doors shut.
            </h2>
            <p className="type-body text-ink-secondary mb-9">
              Most skill lists treat every missing keyword as equally urgent. SkillBridge maps dependencies so you invest effort where leverage compounds — and skip what you already prove.
            </p>

            <ol className="space-y-5 border-t border-rule pt-6">
              {[
                ['01', 'Trace root dependencies instead of endless bullet lists.'],
                ['02', 'Keep verified strengths untouched — never relearn basics.'],
                ['03', 'Separate essential role bridges from optional breadth.'],
              ].map(([num, copy]) => (
                <li key={num} className="flex items-baseline gap-4">
                  <span className="font-index text-[11.5px] text-amber-text shrink-0">{num}</span>
                  <span className="text-[14.5px] leading-relaxed text-ink">{copy}</span>
                </li>
              ))}
            </ol>
          </PaperReveal>
        </div>
      </div>
    </section>
  );
}
