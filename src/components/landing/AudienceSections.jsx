import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { SectionKicker } from '../ui/Interactive';
import { PaperReveal, DRAW_EASE } from '../ui/MotionPrimitives';

export function AudienceSections({ onDiscover }) {
  return (
    <>
      {/* Separate Chapter A — For Students (Elevated Ivory + Architectural Staircase SVG) */}
      <section
        id="students"
        className="bg-paper-elevated py-24 md:py-32 border-b border-rule scroll-mt-16"
      >
        <div className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 items-center">
            <PaperReveal className="lg:col-span-6">
              <SectionKicker index="A" label="For students & recent graduates" className="mb-6" />
              <h2 className="type-display text-ink mb-6">
                Turn scattered coursework into a direction you can explain.
              </h2>
              <p className="type-body-lg text-ink-secondary mb-10 max-w-[48ch]">
                Grades tell you what you memorized. SkillBridge helps you translate lectures, side projects, and curiosity into verified readiness — without chasing every trending framework.
              </p>

              <div className="space-y-6 border-t border-rule pt-7 mb-9">
                {[
                  ['See beyond job buzzwords', 'Understand the concrete capabilities beneath role titles before spending months preparing.'],
                  ['Build proof, not certificates', 'Focus on concise applied artifacts that speak clearly inside internship and graduate interviews.'],
                  ['Choose calmly', 'Compare adjacent first roles so curiosity guides your step rather than fear of falling behind.'],
                ].map(([heading, body]) => (
                  <div key={heading} className="grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-2 sm:gap-6">
                    <h3 className="text-[14.5px] font-semibold text-ink">{heading}</h3>
                    <p className="text-[14.5px] leading-relaxed text-ink-secondary">{body}</p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={onDiscover}
                className="link-ink text-[14.5px] font-medium text-amber-text hover:text-ink"
              >
                <span>Start as a student</span>
                <ArrowRight className="h-4 w-4 link-arrow" strokeWidth={1.5} />
              </button>
            </PaperReveal>

            {/* Custom Architectural Ascending Steps SVG */}
            <PaperReveal delay={0.12} className="lg:col-span-6">
              <div className="border border-rule bg-paper p-7 sm:p-10">
                <p className="type-kicker text-ink-muted mb-8">Student Elevation Sequence</p>
                <svg viewBox="0 0 520 300" className="w-full h-auto" fill="none" role="img" aria-label="Rising architectural steps moving from coursework through applied proof to first career direction">
                  {/* Subtle drafting guide lines */}
                  <line x1="20" y1="255" x2="500" y2="255" stroke="var(--color-rule)" strokeWidth="1" />
                  <line x1="20" y1="180" x2="500" y2="180" stroke="var(--color-rule-subtle)" strokeWidth="0.8" strokeDasharray="3 6" />
                  <line x1="20" y1="105" x2="500" y2="105" stroke="var(--color-rule-subtle)" strokeWidth="0.8" strokeDasharray="3 6" />

                  {/* Stepped Blocks */}
                  <rect x="30" y="198" width="136" height="57" fill="var(--color-paper-sunken)" stroke="var(--color-rule)" strokeWidth="1.1" />
                  <rect x="192" y="138" width="136" height="117" fill="var(--color-verdigris-wash)" stroke="var(--color-verdigris)" strokeWidth="1.1" />
                  <rect x="354" y="68" width="136" height="187" fill="var(--color-amber-wash)" stroke="var(--color-amber)" strokeWidth="1.2" />

                  {/* Drawn Ascending Trajectory */}
                  <motion.path
                    d="M98 188 C155 155, 200 132, 260 124 C320 116, 365 80, 422 52"
                    stroke="var(--color-ink)"
                    strokeWidth="1.8"
                    initial={{ pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 1.15, ease: DRAW_EASE }}
                  />
                  <circle cx="98" cy="188" r="4.5" fill="var(--color-ink)" />
                  <circle cx="260" cy="124" r="5" fill="var(--color-verdigris)" />
                  <rect x="415" y="45" width="14" height="14" transform="rotate(45 422 52)" fill="var(--color-paper)" stroke="var(--color-amber)" strokeWidth="2" />

                  <text x="98" y="230" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="var(--color-ink-secondary)">01</text>
                  <text x="98" y="245" textAnchor="middle" fontSize="12" fontWeight="500" fontFamily="var(--font-sans)" fill="var(--color-ink)">Coursework</text>

                  <text x="260" y="192" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="var(--color-verdigris)">02</text>
                  <text x="260" y="208" textAnchor="middle" fontSize="12" fontWeight="500" fontFamily="var(--font-sans)" fill="var(--color-ink)">Applied Proof</text>

                  <text x="422" y="156" textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="var(--color-amber-text)">03</text>
                  <text x="422" y="172" textAnchor="middle" fontSize="12" fontWeight="500" fontFamily="var(--font-sans)" fill="var(--color-ink)">Clear Direction</text>
                </svg>
              </div>
            </PaperReveal>
          </div>
        </div>
      </section>

      {/* Separate Chapter B — For Working Professionals (Warm Obsidian Contrast, Flipped Balance) */}
      <section
        id="professionals"
        className="bg-ink text-obsidian-ink py-24 md:py-32 scroll-mt-16"
      >
        <div className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 items-center">
            {/* Custom Experience Overlap Bridge SVG (Left) */}
            <PaperReveal className="lg:col-span-6 order-2 lg:order-1">
              <div className="border border-obsidian-rule bg-obsidian-soft/70 p-7 sm:p-10">
                <p className="type-kicker text-obsidian-muted mb-8">Transferable Capital Diagram</p>
                <svg viewBox="0 0 520 260" className="w-full h-auto" fill="none" role="img" aria-label="Diagram showing hard-won experience carrying directly across a focused bridge into a next role">
                  {/* Current Domain Circle */}
                  <circle cx="170" cy="130" r="88" stroke="var(--color-obsidian-muted)" strokeWidth="1.2" strokeDasharray="3 4" fill="rgba(244,239,230,0.03)" />
                  {/* Next Horizon Circle */}
                  <circle cx="350" cy="130" r="88" stroke="var(--color-amber-glow)" strokeWidth="1.4" fill="rgba(229,169,76,0.06)" />
                  {/* Shared Bridge Arch */}
                  <motion.path
                    d="M210 130 C235 92, 285 92, 310 130"
                    stroke="var(--color-amber-glow)"
                    strokeWidth="2.4"
                    initial={{ pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 1.0, ease: DRAW_EASE }}
                  />
                  <circle cx="260" cy="130" r="6" fill="var(--color-amber-glow)" />

                  <text x="135" y="126" textAnchor="middle" fontSize="11.5" fontWeight="500" fontFamily="var(--font-sans)" fill="var(--color-obsidian-ink)">What you</text>
                  <text x="135" y="142" textAnchor="middle" fontSize="11.5" fontWeight="500" fontFamily="var(--font-sans)" fill="var(--color-obsidian-ink)">already carry</text>

                  <text x="260" y="164" textAnchor="middle" fontSize="10" fontFamily="var(--font-mono)" fill="var(--color-amber-glow)">THIN BRIDGE</text>

                  <text x="385" y="126" textAnchor="middle" fontSize="11.5" fontWeight="500" fontFamily="var(--font-sans)" fill="var(--color-obsidian-ink)">Adjacent</text>
                  <text x="385" y="142" textAnchor="middle" fontSize="11.5" fontWeight="500" fontFamily="var(--font-sans)" fill="var(--color-obsidian-ink)">horizon</text>

                  <text x="260" y="242" textAnchor="middle" fontSize="9.5" fontFamily="var(--font-mono)" fill="var(--color-obsidian-muted)">
                    CREDIT EXISTING JUDGMENT · LEARN ONLY THE DELTA
                  </text>
                </svg>
              </div>
            </PaperReveal>

            {/* Right Editorial Narrative */}
            <PaperReveal delay={0.12} className="lg:col-span-6 order-1 lg:order-2">
              <SectionKicker index="B" label="For working professionals" inverted className="mb-6" />
              <h2 className="type-display text-obsidian-ink mb-6">
                You are not starting over.
                <br />
                <span className="italic text-obsidian-muted">You’re pivoting with leverage.</span>
              </h2>
              <p className="type-body-lg text-obsidian-muted mb-10 max-w-[48ch]">
                Your weekends are finite and beginner tutorials waste them. SkillBridge honors the judgment, domain context, and communication habits you’ve already earned — isolating only the narrow bridge between today’s lane and the next.
              </p>

              <div className="border-l border-amber-glow pl-6 space-y-4 mb-9 text-[15px] text-obsidian-ink/90 leading-relaxed">
                <p>Built around realistic weekly hours — calm momentum that survives busy release weeks.</p>
                <p>Highlights unexpected adjacent roles where your existing experience compounds naturally.</p>
              </div>

              <button
                type="button"
                onClick={onDiscover}
                className="link-ink text-[14.5px] font-medium text-amber-glow hover:text-obsidian-ink"
              >
                <span>Map a thoughtful pivot</span>
                <ArrowRight className="h-4 w-4 link-arrow" strokeWidth={1.5} />
              </button>
            </PaperReveal>
          </div>
        </div>
      </section>
    </>
  );
}
