import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { CompassCTA } from '../ui/Button';
import { DRAW_EASE, EDITORIAL_EASE } from '../ui/MotionPrimitives';

export function HeroSection({ onDiscover }) {
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const contourY = useTransform(scrollYProgress, [0, 1], [0, 72]);
  const horizonScale = useTransform(scrollYProgress, [0, 1], [1, 1.035]);
  const headlineY = useTransform(scrollYProgress, [0, 1], [0, -28]);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-paper bg-paper-grain border-b border-rule pt-8 md:pt-12 pb-14 md:pb-20"
    >
      {/* Soft Educational Color Atmosphere (Royal Blue · Emerald · Scholar Gold washes) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-[420px] w-[420px] rounded-full bg-amber-wash/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 -left-20 h-[340px] w-[340px] rounded-full bg-verdigris-wash/75 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 h-[240px] w-[240px] rounded-full bg-sage-wash/60 blur-3xl"
      />

      {/* Full-Bleed Atmospheric Topographic Backdrop with Scroll Drift */}
      <motion.svg
        style={{ y: contourY }}
        viewBox="0 0 1440 720"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path
          d="M-80 180 C240 110, 510 215, 790 130 C1060 48, 1270 115, 1520 50"
          stroke="var(--color-rule-subtle)"
          strokeWidth="1.1"
        />
        <path
          d="M-100 250 C250 175, 520 275, 815 190 C1090 110, 1290 180, 1540 110"
          stroke="var(--color-rule-subtle)"
          strokeWidth="1"
        />
        <path
          d="M-60 485 C290 400, 590 520, 910 385 C1160 280, 1320 345, 1540 265"
          stroke="var(--color-rule-subtle)"
          strokeWidth="1.15"
        />
        <path
          d="M-80 560 C310 475, 620 595, 940 455 C1190 345, 1345 415, 1550 330"
          stroke="var(--color-rule-subtle)"
          strokeWidth="0.95"
        />
        {/* Vertical hairline surveyor grid ticks */}
        {[240, 480, 720, 960, 1200].map((x) => (
          <line
            key={x}
            x1={x}
            y1={0}
            x2={x}
            y2={720}
            stroke="var(--color-rule-subtle)"
            strokeWidth="0.6"
            strokeDasharray="2 12"
          />
        ))}
      </motion.svg>

      <div className="relative z-10 mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14">
        {/* Top Corner Coordinates */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
          className="flex items-center justify-between gap-4 border-b border-rule-subtle pb-4 mb-10 md:mb-14"
        >
          <span className="type-kicker text-amber-text">
            Academy 01 · SkillBridge
          </span>
          <span className="type-kicker text-verdigris hidden sm:inline">
            Interactive Learning &amp; Career Studio
          </span>
          <span className="type-kicker text-amber-text">
            Survey open
          </span>
        </motion.div>

        {/* Commanding Editorial Poster Headline — Centered Full-Width Measure */}
        <motion.div style={{ y: headlineY }} className="mx-auto max-w-[1060px] text-center">
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, ease: EDITORIAL_EASE }}
            className="type-poster text-ink"
          >
            Your future self is built
            <br />
            by{' '}
            <span className="italic font-normal text-ink-secondary">
              what you do{' '}
              <span className="relative inline-block text-ink">
                today.
                {/* Drawn Burnished Amber Ink Stroke */}
                <motion.svg
                  viewBox="0 0 220 18"
                  className="absolute left-[-4%] right-[-4%] bottom-[-6px] h-[14px] w-[108%] pointer-events-none"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M4 12 C58 5, 146 3, 216 10"
                    stroke="var(--color-amber)"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0.3 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.95, delay: 0.45, ease: DRAW_EASE }}
                  />
                </motion.svg>
              </span>
            </span>
          </motion.h1>
        </motion.div>

        {/* Panoramic Elevation Horizon Arc — Unique Composition Anchor */}
        <motion.div
          style={{ scale: horizonScale }}
          className="relative mt-10 md:mt-14 pt-2"
        >
          <svg
            viewBox="0 0 1240 170"
            className="w-full h-auto block overflow-visible"
            fill="none"
            role="img"
            aria-label="Architectural horizon arc linking your starting point today to the career you want"
          >
            {/* Dashed unmapped terrain reference */}
            <path
              d="M12 138 C280 128, 490 92, 740 72 C960 54, 1110 38, 1228 24"
              stroke="var(--color-rule)"
              strokeWidth="1.2"
              strokeDasharray="4 7"
            />
            {/* Secondary hairline elevation chord */}
            <path
              d="M12 146 C310 144, 580 122, 870 96 C1030 82, 1140 72, 1228 60"
              stroke="var(--color-rule-subtle)"
              strokeWidth="1"
            />
            {/* Drawn Active Amber Crossing Route */}
            <motion.path
              d="M12 138 C280 128, 490 92, 740 72 C890 60, 995 49, 1086 38"
              stroke="var(--color-amber)"
              strokeWidth="2.4"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.35, delay: 0.35, ease: DRAW_EASE }}
            />

            {/* Vertical marker hairlines */}
            <line x1="88" y1="133" x2="88" y2="160" stroke="var(--color-ink-muted)" strokeWidth="0.9" />
            <line x1="620" y1="81" x2="620" y2="160" stroke="var(--color-rule)" strokeWidth="0.9" strokeDasharray="2 4" />
            <line x1="1086" y1="38" x2="1086" y2="160" stroke="var(--color-amber)" strokeWidth="1" />

            {/* Waypoint: Today */}
            <motion.g
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, delay: 0.25, ease: EDITORIAL_EASE }}
              transform="translate(88, 134)"
            >
              <circle r="7" fill="var(--color-verdigris)" />
              <circle r="13" stroke="var(--color-verdigris)" strokeWidth="1" opacity="0.35" />
            </motion.g>
            <text x="88" y="114" textAnchor="middle" fill="var(--color-ink-secondary)" fontSize="10" fontFamily="var(--font-mono)" letterSpacing="1.2">
              TODAY
            </text>

            {/* Waypoint: Bridge */}
            <motion.g
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, delay: 0.7, ease: EDITORIAL_EASE }}
              transform="translate(620, 82)"
            >
              <circle r="9" fill="var(--color-paper)" stroke="var(--color-amber)" strokeWidth="2" />
              <circle r="3.4" fill="var(--color-amber)" />
            </motion.g>
            <text x="620" y="60" textAnchor="middle" fill="var(--color-amber-text)" fontSize="10" fontFamily="var(--font-mono)" letterSpacing="1.2">
              FOCUSED BRIDGE
            </text>

            {/* Waypoint: Target Horizon */}
            <motion.g
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 1.05, ease: EDITORIAL_EASE }}
              transform="translate(1086, 38)"
            >
              <rect
                x="-9"
                y="-9"
                width="18"
                height="18"
                transform="rotate(45)"
                fill="var(--color-paper)"
                stroke="var(--color-ink)"
                strokeWidth="1.8"
              />
              <circle r="2.6" fill="var(--color-ink)" />
            </motion.g>
            <text x="1086" y="14" textAnchor="middle" fill="var(--color-ink)" fontSize="10" fontFamily="var(--font-mono)" letterSpacing="1.2">
              NEXT CHAPTER
            </text>
          </svg>
        </motion.div>

        {/* Bottom Asymmetric Band — Supporting Message (Left) + Distinctive CTA (Right) */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.5, ease: EDITORIAL_EASE }}
          className="mt-8 md:mt-10 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-end border-t border-rule pt-8"
        >
          <div className="md:col-span-6 lg:col-span-5">
            <p className="type-body-lg text-ink-secondary">
              Understand where you stand, discover what you’re missing and build a path towards the career you want.
            </p>
            <a
              href="#uncertainty"
              className="mt-5 inline-flex items-center gap-2 font-index text-[11px] uppercase text-ink-muted hover:text-ink transition-colors"
            >
              <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.4} />
              <span>Scroll the atlas</span>
            </a>
          </div>

          <div className="md:col-span-6 lg:col-span-7 flex flex-col sm:flex-row sm:items-center md:justify-end gap-5">
            <CompassCTA label="Discover Your Path" onClick={onDiscover} />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
