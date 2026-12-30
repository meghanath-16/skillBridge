import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { EDITORIAL_EASE, SETTLE_EASE } from './MotionPrimitives';

const STATUS_META = {
  verified: { label: 'Verified', dot: 'bg-verdigris', text: 'text-verdigris' },
  developing: { label: 'Active bridge', dot: 'bg-amber', text: 'text-amber-text' },
  self_reported: { label: 'Self-reported', dot: 'border border-sage bg-transparent', text: 'text-sage' },
  unverified: { label: 'Unverified', dot: 'border border-dashed border-ink-muted bg-transparent', text: 'text-ink-muted' },
};

export function StatusMark({ status = 'unverified', labelOverride, className = '' }) {
  const m = STATUS_META[status] ?? STATUS_META.unverified;
  return (
    <span className={`inline-flex items-center gap-2 font-index text-[11px] uppercase ${m.text} ${className}`}>
      <span className={`inline-block h-2 w-2 rounded-full shrink-0 ${m.dot}`} aria-hidden="true" />
      <span>{labelOverride ?? m.label}</span>
    </span>
  );
}

export function SectionKicker({ index, label, inverted = false, className = '' }) {
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      {index && (
        <span className={`font-index text-[11px] ${inverted ? 'text-amber-glow' : 'text-amber-text'}`}>
          {index}
        </span>
      )}
      {index && (
        <span
          className={`h-px w-6 ${inverted ? 'bg-obsidian-rule' : 'bg-rule'}`}
          aria-hidden="true"
        />
      )}
      <span className={`type-kicker ${inverted ? 'text-obsidian-muted' : 'text-ink-muted'}`}>
        {label}
      </span>
    </div>
  );
}

/**
 * Framer Motion layoutId underline tab switcher
 */
export function SegmentedTabs({
  tabs,
  activeId,
  onChange,
  layoutId = 'sb-tab-indicator',
  inverted = false,
  className = '',
}) {
  return (
    <div
      role="tablist"
      className={`inline-flex flex-wrap items-center gap-6 border-b ${
        inverted ? 'border-obsidian-rule' : 'border-rule'
      } ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`relative pb-3 text-[13.5px] transition-colors cursor-pointer whitespace-nowrap ${
              active
                ? inverted
                  ? 'text-obsidian-ink font-medium'
                  : 'text-ink font-medium'
                : inverted
                  ? 'text-obsidian-muted hover:text-obsidian-ink'
                  : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <span>{tab.label}</span>
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ duration: 0.3, ease: SETTLE_EASE }}
                className={`absolute left-0 right-0 bottom-[-1px] h-[2px] ${
                  inverted ? 'bg-amber-glow' : 'bg-amber'
                }`}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function AccordionRow({
  index,
  title,
  meta,
  open,
  onToggle,
  children,
}) {
  return (
    <div className="border-b border-rule-subtle">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 py-4 px-1 text-left hover:bg-paper-sunken/60 transition-colors cursor-pointer"
      >
        <div className="flex items-baseline gap-4 min-w-0">
          {index && <span className="font-index text-[11px] text-ink-muted shrink-0">{index}</span>}
          <span className="font-editorial text-[20px] text-ink leading-snug">{title}</span>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          {meta && <span className="hidden sm:inline type-kicker text-ink-muted">{meta}</span>}
          <ChevronDown
            className={`h-4 w-4 text-ink-muted transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
            strokeWidth={1.4}
          />
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            className="overflow-hidden"
          >
            <div className="pb-5 pt-1 pl-0 sm:pl-9 text-[14.5px] leading-relaxed text-ink-secondary">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
