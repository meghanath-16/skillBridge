import { useRef, useState } from 'react';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { SectionKicker } from '../ui/Interactive';
import { EDITORIAL_EASE } from '../ui/MotionPrimitives';

const MILESTONES = [
  {
    id: 'm1',
    index: '01',
    title: 'Starting Survey',
    x: 110,
    y: 235,
    kind: 'done',
    note: 'Name the real abilities you bring from study or work, leaving unverified areas open and honest.',
    meta: 'Foundation',
  },
  {
    id: 'm2',
    index: '02',
    title: 'First Core Bridge',
    x: 345,
    y: 175,
    kind: 'done',
    note: 'A single focused study module targeted precisely at your highest-leverage dependency.',
    meta: 'Focused depth',
  },
  {
    id: 'm3',
    index: '03',
    title: 'Applied Practice',
    x: 590,
    y: 215,
    kind: 'current',
    note: 'Produce a tangible artifact — a query notebook, case memo, or architecture note — worth sharing.',
    meta: 'Active step',
  },
  {
    id: 'm4',
    index: '04',
    title: 'Confidence Check',
    x: 840,
    y: 155,
    kind: 'ahead',
    note: 'Pair realistic judgment scenarios with self-awareness so blind spots surface gently.',
    meta: 'Calibration',
  },
  {
    id: 'm5',
    index: '05',
    title: 'Target Horizon',
    x: 1090,
    y: 105,
    kind: 'horizon',
    note: 'Walk into interviews or internal transitions carrying clear proof of readiness.',
    meta: 'Destination',
  },
];

export function JourneyScrollSection() {
  const sectionRef = useRef(null);
  const [selectedId, setSelectedId] = useState('m3');
  const selected = MILESTONES.find((m) => m.id === selectedId) ?? MILESTONES[2];

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 0.8', 'end 0.45'],
  });

  const routeProgress = useTransform(scrollYProgress, [0, 1], [0.15, 1]);

  return (
    <section
      id="journey"
      ref={sectionRef}
      className="bg-paper-elevated py-24 md:py-32 border-b border-rule scroll-mt-16 overflow-hidden"
    >
      <div className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14">
        {/* Centered Editorial Heading */}
        <div className="mx-auto max-w-[680px] text-center mb-14 md:mb-16">
          <SectionKicker index="04" label="Build your personalised journey" className="mb-5 justify-center" />
          <h2 className="type-display text-ink mb-5">
            One calm path. With room for detours.
          </h2>
          <p className="type-body-lg text-ink-secondary">
            Scroll gently and watch the route draw forward. Every milestone links clearly to why it matters now — select any waypoint along the trail to read its brief.
          </p>
        </div>

        {/* Full-Width Panoramic Winding SVG Trail */}
        <div className="overflow-x-auto pb-4">
          <svg
            viewBox="0 0 1200 310"
            className="w-full min-w-[680px] h-auto block"
            fill="none"
            role="img"
            aria-label="Scroll-drawn career journey route with five clickable milestones and an optional detour"
          >
            {/* Contour lines */}
            <path d="M-20 265 C220 190, 470 250, 740 165 C940 102, 1080 120, 1230 62" stroke="var(--color-rule-subtle)" strokeWidth="1" />
            <path d="M-10 140 C260 80, 500 130, 790 70 C990 28, 1110 55, 1230 16" stroke="var(--color-rule-subtle)" strokeWidth="0.9" />

            {/* Optional Detour Branch */}
            <path
              d="M590 215 C645 120, 720 82, 795 76"
              stroke="var(--color-ink-muted)"
              strokeWidth="1.2"
              strokeDasharray="4 5"
              opacity="0.7"
            />
            <circle cx="795" cy="76" r="6" fill="var(--color-paper-elevated)" stroke="var(--color-ink-muted)" strokeDasharray="2 2" strokeWidth="1.2" />
            <text x="795" y="56" textAnchor="middle" fontSize="9.5" fontFamily="var(--font-mono)" fill="var(--color-ink-muted)">
              OPTIONAL DETOUR
            </text>

            {/* Base Dashed Spine */}
            <path
              d="M110 235 C220 235, 240 175, 345 175 C460 175, 480 215, 590 215 C715 215, 725 155, 840 155 C955 155, 985 105, 1090 105"
              stroke="var(--color-rule)"
              strokeWidth="1.8"
              strokeDasharray="5 7"
            />

            {/* Scroll-Driven Burnished Amber Drawn Path */}
            <motion.path
              d="M110 235 C220 235, 240 175, 345 175 C460 175, 480 215, 590 215 C715 215, 725 155, 840 155 C955 155, 985 105, 1090 105"
              stroke="var(--color-amber)"
              strokeWidth="2.8"
              style={{ pathLength: routeProgress }}
            />

            {/* Milestone Nodes */}
            {MILESTONES.map((m) => {
              const active = m.id === selectedId;
              const isDone = m.kind === 'done';
              const isCurrent = m.kind === 'current';
              const isHorizon = m.kind === 'horizon';

              return (
                <g
                  key={m.id}
                  transform={`translate(${m.x}, ${m.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Milestone ${m.index}: ${m.title}`}
                  className="cursor-pointer focus:outline-none"
                  onClick={() => setSelectedId(m.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(m.id);
                    }
                  }}
                >
                  <circle r="34" fill="transparent" />
                  {active && (
                    <circle r="22" stroke="var(--color-amber)" strokeWidth="1" strokeDasharray="3 3" />
                  )}

                  {isHorizon ? (
                    <>
                      <rect
                        x="-11"
                        y="-11"
                        width="22"
                        height="22"
                        transform="rotate(45)"
                        fill="var(--color-paper-elevated)"
                        stroke="var(--color-ink)"
                        strokeWidth="1.9"
                      />
                      <circle r="3" fill="var(--color-ink)" />
                    </>
                  ) : (
                    <>
                      <circle
                        r={isCurrent ? 12 : 10}
                        fill={isDone ? 'var(--color-verdigris)' : 'var(--color-paper-elevated)'}
                        stroke={
                          isDone
                            ? 'var(--color-verdigris)'
                            : isCurrent
                              ? 'var(--color-amber)'
                              : 'var(--color-ink-secondary)'
                        }
                        strokeWidth={isCurrent ? 2.4 : 1.5}
                      />
                      {isCurrent && <circle r="4.2" fill="var(--color-amber)" />}
                      {isDone && (
                        <path
                          d="M -3.5 0 L -1 2.8 L 3.8 -2.8"
                          stroke="var(--color-paper-elevated)"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                    </>
                  )}

                  <text
                    textAnchor="middle"
                    y="-26"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                    fill={active ? 'var(--color-amber-text)' : 'var(--color-ink-muted)'}
                  >
                    {m.index}
                  </text>
                  <text
                    textAnchor="middle"
                    y="32"
                    fontSize="12.5"
                    fontWeight={active ? 600 : 500}
                    fontFamily="var(--font-sans)"
                    fill={active ? 'var(--color-ink)' : 'var(--color-ink-secondary)'}
                  >
                    {m.title}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Active Waybill Strip Beneath the Route */}
        <div className="mx-auto mt-6 max-w-[780px] border-t border-rule pt-7 min-h-[110px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
              className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-4 items-baseline"
            >
              <div>
                <span className="font-index text-[11px] uppercase text-amber-text block">
                  Waypoint {selected.index}
                </span>
                <span className="type-kicker text-ink-muted mt-1 block">{selected.meta}</span>
              </div>
              <div>
                <h3 className="font-editorial text-[25px] text-ink mb-2">{selected.title}</h3>
                <p className="text-[15px] leading-relaxed text-ink-secondary">{selected.note}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
