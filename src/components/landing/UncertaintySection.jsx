import { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Compass } from 'lucide-react';
import { SectionKicker, SegmentedTabs } from '../ui/Interactive';
import { PaperReveal, EDITORIAL_EASE } from '../ui/MotionPrimitives';

const NOISE_QUESTIONS = [
  { id: 'q1', text: 'Should I learn Python, SQL, or JavaScript first?', tag: 'Priority', scatter: { x: 4, y: 10, r: -2.2 } },
  { id: 'q2', text: 'Is my coursework actually enough for real work?', tag: 'Readiness', scatter: { x: 22, y: 6, r: 1.8 } },
  { id: 'q3', text: 'Which career paths match how I actually think?', tag: 'Direction', scatter: { x: -2, y: 14, r: 1.4 } },
  { id: 'q4', text: 'What am I quietly missing for interviews?', tag: 'Gap', scatter: { x: 18, y: 2, r: -1.6 } },
  { id: 'q5', text: 'Am I wasting months studying the wrong topic?', tag: 'Focus', scatter: { x: 8, y: 12, r: 2.1 } },
];

export function UncertaintySection() {
  const [mode, setMode] = useState('noise');
  const clarified = mode === 'clarity';

  return (
    <section
      id="uncertainty"
      className="bg-obsidian bg-obsidian-grain text-obsidian-ink py-24 md:py-32 scroll-mt-16 border-b border-obsidian-rule"
    >
      <div className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-16 items-start">
          {/* Left Sticky Editorial Frame */}
          <PaperReveal className="lg:col-span-5 lg:sticky lg:top-28">
            <SectionKicker index="01" label="The uncertainty students face" inverted className="mb-6" />
            <h2 className="type-display text-obsidian-ink mb-6">
              Too much advice.
              <br />
              <span className="italic text-obsidian-muted">No honest starting mark.</span>
            </h2>
            <p className="type-body-lg text-obsidian-muted mb-9 max-w-[44ch]">
              Most learners aren’t lacking ambition or discipline — they are buried under generic roadmaps written for everyone and therefore suited to no one.
            </p>

            <SegmentedTabs
              inverted
              layoutId="uncertainty-mode"
              activeId={mode}
              onChange={setMode}
              tabs={[
                { id: 'noise', label: 'How it usually feels' },
                { id: 'clarity', label: 'Bring clarity' },
              ]}
            />

            <p className="mt-5 text-[13px] text-obsidian-muted flex items-center gap-2">
              {clarified ? (
                <>
                  <Compass className="h-3.5 w-3.5 text-amber-glow" strokeWidth={1.4} />
                  <span>Every anxious tab settles into one sequenced survey.</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-obsidian-muted" strokeWidth={1.4} />
                  <span>Toggle above to watch scattered questions align.</span>
                </>
              )}
            </p>
          </PaperReveal>

          {/* Right Interactive Noise -> Clarity Composition */}
          <div className="lg:col-span-7">
            <div className="relative border border-obsidian-rule bg-obsidian-soft/50 p-6 sm:p-10 overflow-hidden">
              <div className="flex items-center justify-between border-b border-obsidian-rule pb-4 mb-8">
                <span className="type-kicker text-obsidian-muted">
                  {clarified ? 'Sequenced Survey · 05 Questions' : 'Open Browser Tabs · Unsorted'}
                </span>
                <span className={`font-index text-[11px] uppercase ${clarified ? 'text-amber-glow' : 'text-obsidian-muted'}`}>
                  {clarified ? 'Ordered' : 'Unmapped'}
                </span>
              </div>

              <div className="flex flex-col gap-3.5">
                {NOISE_QUESTIONS.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    layout
                    animate={
                      clarified
                        ? { x: 0, y: 0, rotate: 0, opacity: 1 }
                        : { x: item.scatter.x, y: item.scatter.y, rotate: item.scatter.r, opacity: 0.86 }
                    }
                    transition={{ duration: 0.62, delay: idx * 0.04, ease: EDITORIAL_EASE }}
                    className={`flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b py-4 px-3 transition-colors duration-300 ${
                      clarified
                        ? 'border-obsidian-rule bg-obsidian/70'
                        : 'border-obsidian-rule/70 bg-obsidian-soft/80 border-l border-l-obsidian-rule'
                    }`}
                  >
                    <div className="flex items-baseline gap-4">
                      <span
                        className={`font-index text-[11px] shrink-0 transition-colors ${
                          clarified ? 'text-amber-glow' : 'text-obsidian-muted/60'
                        }`}
                      >
                        {clarified ? `0${idx + 1}` : '??'}
                      </span>
                      <p
                        className={`font-editorial text-[20px] sm:text-[22px] leading-snug ${
                          clarified ? 'text-obsidian-ink' : 'italic text-obsidian-ink/85'
                        }`}
                      >
                        {item.text}
                      </p>
                    </div>
                    <span
                      className={`font-index text-[10.5px] uppercase shrink-0 pl-8 sm:pl-0 ${
                        clarified ? 'text-verdigris-light' : 'text-obsidian-muted/60'
                      }`}
                    >
                      {clarified ? item.tag : 'Unresolved'}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
