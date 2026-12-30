import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, FileCode2, BookOpen } from 'lucide-react';
import { Button } from '../ui/Button';
import { EDITORIAL_EASE } from '../ui/MotionPrimitives';

const TYPE_LABEL = {
  mcq: 'Multiple Choice',
  output_prediction: 'Output Prediction',
  debugging: 'Debugging',
  code_comprehension: 'Code Comprehension',
  conceptual: 'Conceptual Reasoning',
};

export function KnowledgeWorkspace({ session, submitting, onExit, onSubmit }) {
  const questions = session.payload.questions || [];
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const q = questions[index];

  return (
    <div className="py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-4">
        <button type="button" onClick={onExit} className="inline-flex items-center gap-2 text-[13px] text-ink-secondary hover:text-ink cursor-pointer">
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.4} />
          <span>Back to Evaluation Hub</span>
        </button>
        <p className="font-index text-[11px] uppercase text-ink-muted">
          Knowledge · {session.difficulty} · {session.aiSource === 'gemini' ? 'Gemini generated' : 'Source grounded'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Evidence Context Rail (Actual GitHub file or material excerpt!) */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-6">
          <div className="border border-rule bg-paper-sunken p-5">
            <div className="flex items-center gap-2 mb-3 text-amber-text">
              {q.sourceRef?.kind === 'github_file' ? (
                <FileCode2 className="h-4 w-4" strokeWidth={1.4} />
              ) : (
                <BookOpen className="h-4 w-4" strokeWidth={1.4} />
              )}
              <span className="font-index text-[10.5px] uppercase truncate">
                {q.sourceRef?.label || 'Adaptive source'}
              </span>
            </div>

            {q.codeSnippet ? (
              <pre className="overflow-x-auto bg-obsidian text-obsidian-ink p-4 font-mono text-[12.5px] leading-[1.68] border border-obsidian-rule">
                <code>{q.codeSnippet}</code>
              </pre>
            ) : (
              <p className="text-[13.5px] leading-relaxed text-ink-secondary">
                No excerpt attached to this conceptual prompt — reason from real production engineering principles.
              </p>
            )}
          </div>

          {/* Index Strip */}
          <ol className="flex flex-wrap gap-2">
            {questions.map((item, idx) => {
              const answered = Boolean(answers[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIndex(idx)}
                  className={`h-8 px-3 font-index text-[11px] border cursor-pointer ${
                    idx === index
                      ? 'border-ink bg-ink text-paper'
                      : answered
                        ? 'border-verdigris bg-verdigris-wash text-verdigris'
                        : 'border-rule text-ink-muted hover:border-ink'
                  }`}
                >
                  {item.indexLabel}
                </button>
              );
            })}
          </ol>
        </aside>

        {/* Right Distinct Question Stage */}
        <section className="lg:col-span-7">
          <motion.div
            key={q.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <span className="type-kicker text-amber-text">
                {q.indexLabel} / 0{questions.length} · {TYPE_LABEL[q.type] || q.type}
              </span>
              <span className="font-index text-[10.5px] uppercase text-ink-muted">{q.skill}</span>
            </div>

            <h1 className="font-editorial text-[clamp(1.45rem,2.3vw,1.95rem)] leading-[1.28] text-ink mb-8">
              {q.prompt}
            </h1>

            {q.type === 'conceptual' ? (
              <div className="space-y-4 mb-9">
                <textarea
                  rows={6}
                  value={answers[q.id] || ''}
                  onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                  placeholder="Write your explanation clearly, naming concrete trade-offs…"
                  className="w-full border border-rule bg-paper-elevated p-4 font-editorial text-[16px] leading-relaxed text-ink focus:border-ink focus:outline-none"
                />
                {q.rubricHints?.length > 0 && (
                  <p className="font-index text-[10.5px] uppercase text-ink-muted">
                    Concepts to weigh: {q.rubricHints.join(' · ')}
                  </p>
                )}
              </div>
            ) : (
              <div className="border-t border-rule divide-y divide-rule-subtle mb-9" role="radiogroup">
                {(q.options || []).map((opt) => {
                  const picked = answers[q.id] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={picked}
                      onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt.id }))}
                      className={`flex w-full items-start gap-4 py-4 px-3 text-left transition-colors cursor-pointer ${
                        picked ? 'bg-paper-elevated border-l-2 border-l-amber' : 'hover:bg-paper-sunken/60'
                      }`}
                    >
                      <span className={`mt-1 h-4 w-4 shrink-0 rounded-full border flex items-center justify-center ${
                        picked ? 'border-amber' : 'border-ink-muted'
                      }`}>
                        {picked && <span className="h-2 w-2 rounded-full bg-amber" />}
                      </span>
                      <span className="text-[15px] leading-relaxed text-ink">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-rule pt-6">
              {index > 0 ? (
                <button type="button" onClick={() => setIndex((i) => i - 1)} className="inline-flex items-center gap-2 text-[14px] text-ink-secondary hover:text-ink cursor-pointer">
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.4} />
                  <span>Previous</span>
                </button>
              ) : <span />}

              {index < questions.length - 1 ? (
                <Button variant="primary" size="lg" onClick={() => setIndex((i) => i + 1)}>
                  <span>Next</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              ) : (
                <Button variant="amber" size="lg" disabled={submitting} onClick={() => onSubmit(answers)}>
                  <span>{submitting ? 'Evaluating…' : 'Submit knowledge check'}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              )}
            </div>
          </motion.div>
        </section>
      </div>
    </div>
  );
}
