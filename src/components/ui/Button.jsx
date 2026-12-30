import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { SETTLE_EASE, EDITORIAL_EASE } from './MotionPrimitives';

const VARIANT_CLASSES = {
  primary: 'bg-ink text-paper border-ink hover:bg-ink-secondary hover:border-ink-secondary',
  secondary: 'bg-transparent text-ink border-rule hover:border-ink hover:bg-paper-sunken',
  ghost: 'bg-transparent text-ink-secondary border-transparent hover:text-ink hover:bg-paper-sunken',
  amber: 'bg-amber-text text-paper-elevated border-amber-text hover:bg-amber hover:border-amber',
  inverted: 'bg-amber-glow text-obsidian border-amber-glow hover:bg-obsidian-ink hover:border-obsidian-ink',
  'inverted-outline':
    'bg-transparent text-obsidian-ink border-obsidian-rule hover:border-obsidian-ink hover:bg-obsidian-soft',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3.5 text-[13px] gap-1.5',
  md: 'h-11 px-5 text-[14px] gap-2',
  lg: 'h-12 px-6 text-[15px] gap-2.5',
};

const BASE_CLASSES =
  'inline-flex items-center justify-center rounded-[3px] border font-medium whitespace-nowrap transition-[background-color,border-color,color,opacity] duration-150 disabled:opacity-45 disabled:pointer-events-none cursor-pointer';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) {
  return (
    <motion.button
      whileTap={{ y: 1 }}
      transition={{ duration: 0.1, ease: SETTLE_EASE }}
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export function ButtonLink({
  to,
  variant = 'primary',
  size = 'md',
  className = '',
  children,
}) {
  return (
    <Link
      to={to}
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
    >
      {children}
    </Link>
  );
}

/**
 * Signature Hero CTA — "Discover Your Path"
 * Tactile drafting button with corner hairlines, amber fill sweep,
 * rotating compass crosshair, and directional arrow glide.
 */
export function CompassCTA({ label = 'Discover Your Path', onClick, className = '' }) {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      whileTap={{ scale: 0.985 }}
      transition={{ duration: 0.15, ease: SETTLE_EASE }}
      className={`group relative inline-flex items-center gap-4 border border-ink bg-ink px-7 py-4 text-paper overflow-hidden cursor-pointer ${className}`}
    >
      {/* Deep Bronze-Amber Sweeping Ink Layer (AA+ contrast with paper ink) */}
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 bg-amber-text origin-left"
        initial={false}
        animate={{ scaleX: hovered ? 1 : 0 }}
        transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
      />

      {/* Precision Corner Reticle Mark */}
      <motion.svg
        viewBox="0 0 24 24"
        className="relative z-10 h-5 w-5 shrink-0"
        fill="none"
        aria-hidden="true"
        animate={{ rotate: hovered ? 90 : 0 }}
        transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
      >
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.1" opacity="0.65" />
        <line x1="12" y1="2" x2="12" y2="6" stroke="currentColor" strokeWidth="1.2" />
        <line x1="12" y1="18" x2="12" y2="22" stroke="currentColor" strokeWidth="1.2" />
        <line x1="2" y1="12" x2="6" y2="12" stroke="currentColor" strokeWidth="1.2" />
        <line x1="18" y1="12" x2="22" y2="12" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="12" cy="12" r="2" fill="var(--color-amber-glow)" />
      </motion.svg>

      <span className="relative z-10 flex flex-col items-start text-left leading-none">
        <span className="font-index text-[9.5px] uppercase opacity-75 mb-1 tracking-[0.12em]">
          Begin your survey
        </span>
        <span className="font-editorial text-[20px] tracking-[-0.01em]">{label}</span>
      </span>

      <motion.span
        className="relative z-10 ml-2 pl-4 border-l border-paper/25 flex items-center"
        animate={{ x: hovered ? 3 : 0 }}
        transition={{ duration: 0.22, ease: SETTLE_EASE }}
        aria-hidden="true"
      >
        <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
      </motion.span>
    </motion.button>
  );
}
