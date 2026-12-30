import { motion } from 'framer-motion';

export const EDITORIAL_EASE = [0.22, 1, 0.36, 1];
export const DRAW_EASE = [0.65, 0, 0.35, 1];
export const SETTLE_EASE = [0.16, 1, 0.3, 1];

export function PaperReveal({
  children,
  className = '',
  delay = 0,
  y = 20,
  once = true,
  amount = 0.2,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount }}
      transition={{ duration: 0.65, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function InkRule({ className = '', color = 'bg-rule', delay = 0 }) {
  return (
    <motion.div
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.85, delay, ease: DRAW_EASE }}
      className={`h-px origin-left ${color} ${className}`}
      aria-hidden="true"
    />
  );
}
