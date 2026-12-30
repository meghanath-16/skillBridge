import { motion } from 'framer-motion';
import { EDITORIAL_EASE } from '../ui/MotionPrimitives';

const LEVELS = ['Familiar', 'Working', 'Proficient', 'Advanced'];

function formatShortDate(raw) {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
}

export function GrowthTimeline({ growthHistory = [] }) {
  if (growthHistory.length === 0) {
    return (
      <div className="border-t border-rule pt-6">
        <p className="font-editorial italic text-[20px] text-ink-secondary">
          Your growth ledger opens once you record your first skill or complete a milestone on the journey map.
        </p>
      </div>
    );
  }

  // Show chronological points (up to latest 6 for clean legibility)
  const plotItems = [...growthHistory].slice(0, 6).reverse();
  const hasRealProgression = growthHistory.some((g) => g.fromLevel !== 'Baseline');

  return (
    <div className="space-y-8">
      {/* Bespoke Horizontal Proficiency Strata Plot */}
      <div className="border border-rule bg-paper-elevated p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-rule-subtle">
          <span className="type-kicker text-ink-muted">
            {hasRealProgression ? 'Recorded Proficiency Shifts' : 'Starting Skill Baseline'}
          </span>
          <span className="font-index text-[10.5px] uppercase text-ink-muted">
            {LEVELS.join(' · ')}
          </span>
        </div>

        <div className="space-y-5">
          {plotItems.map((ev, idx) => {
            const pct = (Math.min(4, Math.max(1, ev.numericScore)) / 4) * 100;
            const isGrowth = ev.fromLevel !== 'Baseline';

            return (
              <div key={ev.id || idx} className="grid grid-cols-1 sm:grid-cols-[150px_1fr_92px] gap-2 sm:gap-5 items-center">
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-ink truncate">{ev.skillName}</p>
                  <p className="font-index text-[10px] text-ink-muted">
                    {formatShortDate(ev.date)}
                  </p>
                </div>

                <div className="relative h-6 flex items-center" aria-hidden="true">
                  {/* Four notch guide ticks */}
                  {[25, 50, 75, 100].map((mark) => (
                    <span
                      key={mark}
                      className="absolute h-2.5 w-px bg-rule-subtle"
                      style={{ left: `${mark}%` }}
                    />
                  ))}
                  <div className="absolute left-0 right-0 h-px bg-rule" />
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.65, delay: idx * 0.06, ease: EDITORIAL_EASE }}
                    className={`absolute left-0 h-[3px] origin-left ${
                      isGrowth ? 'bg-amber' : 'bg-verdigris'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                  <span
                    className={`absolute h-3 w-3 -ml-1.5 rounded-full ${
                      isGrowth ? 'bg-amber ring-4 ring-amber-wash' : 'bg-verdigris'
                    }`}
                    style={{ left: `${pct}%` }}
                  />
                </div>

                <div className="sm:text-right">
                  <span className={`font-index text-[11px] uppercase ${isGrowth ? 'text-amber-text' : 'text-verdigris'}`}>
                    {ev.toLevel}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Latest Delta Bracket Ledger */}
      <ul className="divide-y divide-rule-subtle border-y border-rule-subtle">
        {growthHistory.slice(0, 4).map((ev) => (
          <li
            key={`log-${ev.id}`}
            className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div>
              <p className="text-[14.5px] font-medium text-ink">{ev.skillName}</p>
              <p className="text-[13px] text-ink-secondary">{ev.reason}</p>
            </div>
            <div className="inline-flex items-center gap-2 font-index text-[11px] shrink-0">
              <span className="text-ink-muted">{ev.fromLevel}</span>
              <span className="text-amber-text" aria-hidden="true">→</span>
              <span className={ev.fromLevel === 'Baseline' ? 'text-verdigris' : 'text-amber-text font-medium'}>
                {ev.toLevel}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
