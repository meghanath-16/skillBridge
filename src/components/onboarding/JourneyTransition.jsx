import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '../ui/Button';
import { DRAW_EASE, EDITORIAL_EASE } from '../ui/MotionPrimitives';

export function JourneyTransition({ profileRecord, onStartAssessments, onEnterDashboard }) {
  const sp = profileRecord?.startingProfile;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-obsidian bg-obsidian-grain text-obsidian-ink px-6 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="max-w-[780px] w-full flex flex-col items-center">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: EDITORIAL_EASE }}
          className="type-kicker text-amber-glow mb-6"
        >
          {sp?.archetypeTitle || 'Personal Learning Plan Ready'}
        </motion.p>

        <svg viewBox="0 0 420 54" className="w-full max-w-[360px] h-auto mb-8" fill="none" aria-hidden="true">
          <path d="M12 40 C120 12, 300 12, 408 40" stroke="var(--color-obsidian-rule)" strokeWidth="1.2" strokeDasharray="4 6" />
          <motion.path
            d="M12 40 C120 12, 300 12, 408 40"
            stroke="var(--color-amber-glow)"
            strokeWidth="2.4"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, delay: 0.2, ease: DRAW_EASE }}
          />
          <circle cx="12" cy="40" r="4.5" fill="var(--color-verdigris-light)" />
          <rect
            x="401"
            y="33"
            width="14"
            height="14"
            transform="rotate(45 408 40)"
            fill="var(--color-obsidian)"
            stroke="var(--color-amber-glow)"
            strokeWidth="1.8"
          />
        </svg>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.3, ease: EDITORIAL_EASE }}
          className="type-poster text-obsidian-ink mb-5"
        >
          Now test what you <span className="italic text-amber-glow">know.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.55, ease: EDITORIAL_EASE }}
          className="type-body-lg text-obsidian-muted max-w-[56ch] mb-4"
        >
          {sp?.headline || 'Your starting goals are saved.'} Next, take your diagnostic assignments calibrated to your GitHub projects and declared technologies.
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="text-[13.5px] text-verdigris-light max-w-[54ch] mb-9"
        >
          Score 70% or higher to advance directly — or below 70% to unlock a deep Big Mastery Test on what you know plus a personalized roadmap &amp; certifications for missed topics.
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.85, duration: 0.4 }}
          className="flex flex-wrap items-center justify-center gap-4"
        >
          <Button variant="inverted" size="lg" onClick={onStartAssessments || onEnterDashboard}>
            <span>Take my assignments</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Button>
          <Button variant="inverted-outline" size="lg" onClick={onEnterDashboard}>
            <span>Open goal tracker first</span>
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );
}
