import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Compass, ArrowRight } from 'lucide-react';
import { DestinationEmblem } from './DestinationEmblems';
import { StatusMark, SegmentedTabs } from '../ui/Interactive';
import { DRAW_EASE, EDITORIAL_EASE } from '../ui/MotionPrimitives';

// 7 organic elevation coordinates across a 1260x320 panoramic ridge
const NODE_COORDS = [
  { x: 92, y: 242 },
  { x: 274, y: 188 },
  { x: 458, y: 224 },
  { x: 636, y: 148 },
  { x: 822, y: 180 },
  { x: 1002, y: 106 },
  { x: 1168, y: 74 },
];

function makeCurve(a, b) {
  const cx = (a.x + b.x) / 2;
  return `M ${a.x} ${a.y} C ${cx} ${a.y}, ${cx} ${b.y}, ${b.x} ${b.y}`;
}

export function CareerJourneyMap({
  destinations,
  selectedId,
  onSelect,
  unlockedDestinationId,
  userSkills,
  busyMilestoneId,
  onToggleMilestone,
  onAssessDestination,
}) {
  const [view, setView] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'ledger' : 'map',
  );
  const [assessNote, setAssessNote] = useState('Grounded');

  const selected =
    destinations.find((d) => d.id === selectedId) ||
    destinations.find((d) => d.status === 'current') ||
    destinations[0];

  const userSkillMap = useMemo(
    () => new Map((userSkills || []).map((s) => [s.name.toLowerCase(), s])),
    [userSkills],
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const idx = destinations.findIndex((d) => d.id === selected?.id);
        if (idx === -1) return;
        const nextIdx =
          e.key === 'ArrowRight'
            ? Math.min(destinations.length - 1, idx + 1)
            : Math.max(0, idx - 1);
        onSelect(destinations[nextIdx].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [destinations, selected, onSelect]);

  return (
    <div className="border-y border-rule bg-paper-elevated">
      <div className="sr-only" role="status" aria-live="polite">
        {unlockedDestinationId ? 'Destination reached. Your next destination is now open.' : ''}
      </div>
      {/* Top Toolbar */}
      <div className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14 py-4 border-b border-rule-subtle flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Compass className="h-4 w-4 text-amber-text" strokeWidth={1.4} />
          <span className="type-kicker text-ink">
            Interactive Career Journey · 7 Destinations
          </span>
          <span className="hidden lg:inline text-[12px] text-ink-muted ml-2">
            Click any emblem or use ← / → keys to inspect milestones
          </span>
        </div>

        <SegmentedTabs
          layoutId="journey-map-view"
          activeId={view}
          onChange={setView}
          tabs={[
            { id: 'map', label: 'Visual Map' },
            { id: 'ledger', label: 'Ledger' },
          ]}
        />
      </div>

      {/* Panoramic Interactive Ridge Map OR Clean Mobile Ledger */}
      {view === 'map' ? (
        <div className="relative overflow-x-auto bg-paper-grain">
          <div className="mx-auto max-w-[1360px] px-4 md:px-8 pt-4 pb-2">
            <svg
              viewBox="0 0 1260 320"
              className="w-full min-w-[760px] h-auto block"
              fill="none"
              role="region"
              aria-label="Interactive seven-destination career journey map"
            >
              {/* Soft Topographic Contours */}
              <path d="M-20 278 C240 218, 470 264, 720 180 C930 112, 1110 128, 1290 54" stroke="var(--color-rule-subtle)" strokeWidth="1.2" />
              <path d="M-20 306 C260 250, 500 294, 750 214 C960 148, 1130 162, 1290 96" stroke="var(--color-rule-subtle)" strokeWidth="1" />
              <path d="M-10 176 C220 118, 450 156, 690 88 C900 32, 1080 62, 1270 10" stroke="var(--color-rule-subtle)" strokeWidth="0.9" />

              {/* Subtle Vertical Meridian Ticks */}
              {NODE_COORDS.map((c, idx) => (
                <line
                  key={`mer-${idx}`}
                  x1={c.x}
                  y1={c.y + 30}
                  x2={c.x}
                  y2={304}
                  stroke="var(--color-rule-subtle)"
                  strokeWidth="0.7"
                  strokeDasharray="2 6"
                />
              ))}

              {/* Base Dashed Route Spine */}
              {destinations.slice(0, -1).map((dest, idx) => {
                const a = NODE_COORDS[idx];
                const b = NODE_COORDS[idx + 1];
                const next = destinations[idx + 1];
                const isDoneSeg = dest.status === 'completed' && next.status === 'completed';
                const isActiveSeg = dest.status === 'completed' && next.status === 'current';

                return (
                  <g key={`seg-${dest.id}`}>
                    <path
                      d={makeCurve(a, b)}
                      stroke="var(--color-rule)"
                      strokeWidth="1.6"
                      strokeDasharray="5 7"
                    />
                    {(isDoneSeg || isActiveSeg) && (
                      <motion.path
                        d={makeCurve(a, b)}
                        stroke={isDoneSeg ? 'var(--color-verdigris)' : 'var(--color-amber)'}
                        strokeWidth={isActiveSeg ? 2.8 : 2.4}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.9, delay: idx * 0.1, ease: DRAW_EASE }}
                      />
                    )}
                  </g>
                );
              })}

              {/* Seven Distinct Destination Emblem Stations */}
              {destinations.map((dest, idx) => {
                const pt = NODE_COORDS[idx];
                const isSelected = selected?.id === dest.id;
                const isCompleted = dest.status === 'completed';
                const isCurrent = dest.status === 'current';
                const justUnlocked = unlockedDestinationId === dest.id;
                const doneMs = dest.milestones.filter((m) => m.status === 'completed').length;

                return (
                  <g
                    key={dest.id}
                    transform={`translate(${pt.x}, ${pt.y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Destination ${dest.order}: ${dest.title}, ${dest.status}, ${doneMs} of ${dest.milestones.length} milestones complete`}
                    aria-pressed={isSelected}
                    className="cursor-pointer focus:outline-none"
                    onClick={() => onSelect(dest.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelect(dest.id);
                      }
                    }}
                  >
                    <circle r="44" fill="transparent" />

                    {/* Concentric Unlock Ring */}
                    {(isCurrent || justUnlocked) && (
                      <motion.circle
                        r="30"
                        stroke={justUnlocked ? 'var(--color-verdigris)' : 'var(--color-amber)'}
                        strokeWidth="1.2"
                        fill="none"
                        initial={{ scale: 0.95, opacity: 0.7 }}
                        animate={{ scale: 1.45, opacity: 0 }}
                        transition={{
                          duration: 1.8,
                          repeat: justUnlocked ? 1 : Infinity,
                          repeatDelay: 1.2,
                          ease: EDITORIAL_EASE,
                        }}
                      />
                    )}

                    {/* Selected Drafting Frame */}
                    {isSelected && (
                      <circle
                        r="33"
                        stroke="var(--color-ink)"
                        strokeWidth="1.1"
                        strokeDasharray="3 3"
                        fill="none"
                      />
                    )}

                    {/* Station Base Medallion */}
                    <circle
                      r="25"
                      fill={
                        isCompleted
                          ? 'var(--color-verdigris-wash)'
                          : isCurrent
                            ? 'var(--color-amber-wash)'
                            : 'var(--color-paper)'
                      }
                      stroke={
                        isCompleted
                          ? 'var(--color-verdigris)'
                          : isCurrent
                            ? 'var(--color-amber)'
                            : 'var(--color-rule)'
                      }
                      strokeWidth={isCurrent || isSelected ? 2 : 1.3}
                    />

                    {/* Embedded Unique Architectural Emblem */}
                    <g transform="translate(-13, -13)">
                      <DestinationEmblem
                        visualKey={dest.visualKey}
                        className="h-[26px] w-[26px]"
                        stroke={
                          isCompleted
                            ? 'var(--color-verdigris)'
                            : isCurrent
                              ? 'var(--color-ink)'
                              : 'var(--color-ink-muted)'
                        }
                        accent={
                          isCompleted
                            ? 'var(--color-verdigris)'
                            : isCurrent
                              ? 'var(--color-amber)'
                              : 'var(--color-ink-muted)'
                        }
                      />
                    </g>

                    {/* Completed Corner Check Stamp */}
                    {isCompleted && (
                      <g transform="translate(18, -18)">
                        <circle r="8" fill="var(--color-verdigris)" stroke="var(--color-paper-elevated)" strokeWidth="1.5" />
                        <path d="M -3 0 L -0.8 2.3 L 3.3 -2.2" stroke="var(--color-paper-elevated)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </g>
                    )}

                    {/* Index above */}
                    <text
                      textAnchor="middle"
                      y="-38"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                      letterSpacing="1"
                      fill={isCurrent ? 'var(--color-amber-text)' : isCompleted ? 'var(--color-verdigris)' : 'var(--color-ink-muted)'}
                    >
                      0{dest.order}
                    </text>

                    {/* Label below */}
                    <text
                      textAnchor="middle"
                      y="45"
                      fontSize="12.5"
                      fontWeight={isSelected || isCurrent ? 600 : 500}
                      fontFamily="var(--font-sans)"
                      fill={isSelected || isCurrent ? 'var(--color-ink)' : 'var(--color-ink-secondary)'}
                    >
                      {dest.shortLabel}
                    </text>

                    <text
                      textAnchor="middle"
                      y="60"
                      fontSize="9.5"
                      fontFamily="var(--font-mono)"
                      fill={isCurrent ? 'var(--color-amber-text)' : 'var(--color-ink-muted)'}
                    >
                      {isCompleted
                        ? 'REACHED'
                        : isCurrent
                          ? `ACTIVE · ${doneMs}/${dest.milestones.length}`
                          : `${doneMs}/${dest.milestones.length} STEPS`}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      ) : (
        /* Accessible Editorial Ledger Strip for Mobile or Quick Scan */
        <div className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 py-6 border-b border-rule-subtle">
          <div className="flex flex-wrap gap-2">
            {destinations.map((dest) => {
              const active = selected?.id === dest.id;
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => onSelect(dest.id)}
                  className={`inline-flex items-center gap-2 px-3 py-2 border text-[13px] rounded-[2px] cursor-pointer transition-colors ${
                    active
                      ? 'border-ink bg-ink text-paper'
                      : dest.status === 'completed'
                        ? 'border-verdigris bg-verdigris-wash text-verdigris'
                        : dest.status === 'current'
                          ? 'border-amber bg-amber-wash text-amber-text'
                          : 'border-rule text-ink-secondary hover:border-ink'
                  }`}
                >
                  <span className="font-index text-[10.5px]">0{dest.order}</span>
                  <span>{dest.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Expandable Architectural Destination Dossier (Directly Integrated Below Map) */}
      <div className="border-t border-rule bg-paper">
        <div className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14 py-10">
          <AnimatePresence mode="wait">
            {selected && (
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10"
              >
                {/* Col 1: Emblem, Narrative & Required Skills */}
                <div className="lg:col-span-4 lg:pr-8 lg:border-r border-rule">
                  <div className="flex items-start justify-between gap-4 mb-5">
                    <div className="flex h-12 w-12 items-center justify-center border border-rule bg-paper-elevated">
                      <DestinationEmblem
                        visualKey={selected.visualKey}
                        className="h-7 w-7"
                        stroke={selected.status === 'completed' ? 'var(--color-verdigris)' : 'var(--color-ink)'}
                        accent={selected.status === 'completed' ? 'var(--color-verdigris)' : 'var(--color-amber)'}
                      />
                    </div>
                    <StatusMark
                      status={
                        selected.status === 'completed'
                          ? 'verified'
                          : selected.status === 'current'
                            ? 'developing'
                            : 'unverified'
                      }
                      labelOverride={
                        selected.status === 'completed'
                          ? 'Completed'
                          : selected.status === 'current'
                            ? 'Current Destination'
                            : 'Upcoming'
                      }
                    />
                  </div>

                  <p className="font-index text-[11px] uppercase text-ink-muted mb-2">
                    Destination 0{selected.order} of 0{destinations.length}
                  </p>
                  <h3 className="font-editorial text-[30px] leading-[1.12] text-ink mb-2">
                    {selected.title}
                  </h3>
                  <p className="font-editorial italic text-[17px] text-ink-secondary mb-4">
                    {selected.tagline}
                  </p>
                  <p className="text-[14.5px] leading-relaxed text-ink-secondary mb-6">
                    {selected.description}
                  </p>

                  <div>
                    <p className="type-kicker text-ink-muted mb-3">Required skills</p>
                    <ul className="space-y-2">
                      {selected.requiredSkills.map((skill) => {
                        const match = userSkillMap.get(skill.toLowerCase());
                        return (
                          <li key={skill} className="flex items-center justify-between text-[13.5px]">
                            <span className="text-ink">{skill}</span>
                            <span
                              className={`font-index text-[10.5px] uppercase ${
                                match && ['proficient', 'advanced', 'working'].includes(match.proficiency)
                                  ? 'text-verdigris'
                                  : match
                                    ? 'text-amber-text'
                                    : 'text-sienna'
                              }`}
                            >
                              {match ? match.proficiency : 'To build'}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>

                {/* Col 2: Interactive Learning Milestones */}
                <div className="lg:col-span-5">
                  <div className="flex items-baseline justify-between mb-4">
                    <p className="type-kicker text-ink-muted">Learning Milestones</p>
                    <span className="font-index text-[11px] text-ink-muted">
                      {selected.milestones.filter((m) => m.status === 'completed').length} /{' '}
                      {selected.milestones.length} complete
                    </span>
                  </div>

                  <ul className="border-t border-rule divide-y divide-rule-subtle">
                    {selected.milestones.map((ms) => {
                      const done = ms.status === 'completed';
                      const busy = busyMilestoneId === ms.id;
                      return (
                        <li key={ms.id} className="py-4">
                          <div className="flex items-start gap-3.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onToggleMilestone(ms.id)}
                              aria-label={
                                done
                                  ? `Mark "${ms.title}" incomplete`
                                  : `Mark "${ms.title}" complete`
                              }
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                                done
                                  ? 'border-verdigris bg-verdigris text-paper-elevated'
                                  : ms.status === 'current'
                                    ? 'border-amber bg-amber-wash text-transparent hover:border-verdigris'
                                    : 'border-rule bg-paper-elevated text-transparent hover:border-ink'
                              }`}
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => onToggleMilestone(ms.id)}
                                  className={`text-left text-[15px] font-medium leading-snug transition-colors cursor-pointer ${
                                    done
                                      ? 'text-verdigris line-through decoration-verdigris/40'
                                      : 'text-ink hover:text-amber-text'
                                  }`}
                                >
                                  {ms.title}
                                </button>
                                <span className="font-index text-[10.5px] uppercase text-ink-muted shrink-0">
                                  {ms.kind} · {ms.estimatedMinutes}m
                                </span>
                              </div>
                              <p className="text-[13.5px] leading-relaxed text-ink-secondary mt-1">
                                {ms.description}
                              </p>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Col 3: Assessment Calibration Status */}
                <div className="lg:col-span-3 lg:pl-8 lg:border-l border-rule flex flex-col justify-between gap-6">
                  <div>
                    <p className="type-kicker text-ink-muted mb-3">Assessment Status</p>
                    <h4 className="font-editorial text-[22px] text-ink leading-snug mb-2">
                      {selected.assessment.title}
                    </h4>
                    <p className="text-[13.5px] leading-relaxed text-ink-secondary mb-5">
                      {selected.assessment.description}
                    </p>

                    {selected.assessment.status === 'completed' ? (
                      <div className="border-l-2 border-verdigris pl-4 py-1">
                        <p className="font-index text-[10.5px] uppercase text-verdigris mb-1">
                          Calibration completed
                        </p>
                        <p className="text-[14px] text-ink">
                          {selected.assessment.outcome || 'Recorded'}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <label htmlFor="assess-outcome" className="type-kicker text-ink-muted block">
                          Honest readiness note
                        </label>
                        <select
                          id="assess-outcome"
                          value={assessNote}
                          onChange={(e) => setAssessNote(e.target.value)}
                          className="w-full border-0 border-b border-rule bg-transparent py-2 text-[14px] font-editorial text-ink focus:border-ink focus:outline-none cursor-pointer"
                        >
                          <option value="Grounded & solid">Grounded & solid</option>
                          <option value="Needs quick revisit">Needs quick revisit</option>
                          <option value="Ready for projects">Ready for projects</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => onAssessDestination(selected.id, assessNote)}
                          className="link-ink mt-2 text-[13.5px] font-medium text-amber-text hover:text-ink"
                        >
                          <span>Record assessment check</span>
                          <ArrowRight className="h-3.5 w-3.5 link-arrow" strokeWidth={1.5} />
                        </button>
                      </div>
                    )}
                  </div>

                  {selected.order < destinations.length && (
                    <button
                      type="button"
                      onClick={() => onSelect(destinations[selected.order].id)}
                      className="inline-flex items-center justify-between border-t border-rule-subtle pt-4 text-[13px] text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                    >
                      <span>Next: {destinations[selected.order].shortLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.4} />
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
