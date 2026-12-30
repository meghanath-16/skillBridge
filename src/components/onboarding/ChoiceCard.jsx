import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { SETTLE_EASE } from '../ui/MotionPrimitives';

export function ChoiceCard({ index, title, subtitle, tag, selected, onClick }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      whileTap={{ scale: 0.992 }}
      transition={{ duration: 0.14, ease: SETTLE_EASE }}
      className={`group relative flex w-full items-center justify-between gap-5 border py-5 px-5 sm:px-6 text-left transition-colors duration-200 cursor-pointer ${
        selected
          ? 'border-ink bg-paper-elevated'
          : 'border-rule bg-transparent hover:border-ink-secondary hover:bg-paper-sunken/65'
      }`}
    >
      {/* Left Burnished Amber Accent Thread */}
      <motion.span
        aria-hidden="true"
        className="absolute left-0 top-0 bottom-0 w-[3px] bg-amber origin-top"
        initial={false}
        animate={{ scaleY: selected ? 1 : 0 }}
        transition={{ duration: 0.25, ease: SETTLE_EASE }}
      />

      <div className="flex items-baseline gap-4 min-w-0">
        <span
          className={`font-index text-[11px] shrink-0 transition-colors ${
            selected ? 'text-amber-text' : 'text-ink-muted group-hover:text-ink-secondary'
          }`}
        >
          {index}
        </span>
        <div className="min-w-0">
          <p className="font-editorial text-[21px] sm:text-[22px] leading-snug text-ink">
            {title}
          </p>
          {subtitle && (
            <p className="mt-1 text-[13.5px] leading-relaxed text-ink-secondary">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {tag && (
          <span className="hidden sm:inline font-index text-[10px] uppercase text-ink-muted">
            {tag}
          </span>
        )}
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
            selected
              ? 'border-amber bg-amber text-paper-elevated'
              : 'border-rule text-transparent group-hover:border-ink-muted'
          }`}
          aria-hidden="true"
        >
          <Check className="h-3.5 w-3.5" strokeWidth={2} />
        </span>
      </div>
    </motion.button>
  );
}
