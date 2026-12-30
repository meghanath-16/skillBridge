import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { Button } from '../ui/Button';
import { SectionKicker } from '../ui/Interactive';
import { EDITORIAL_EASE } from '../ui/MotionPrimitives';

const COMPETENCY_NAMES = {
  conceptual: 'Conceptual',
  codeComprehension: 'Comprehension',
  dsa: 'DSA',
  implementation: 'Implementation',
  debugging: 'Debugging',
  architecture: 'Architecture',
};

export function DebriefPanel({ attempt, onBack, onStartBigTest, busyBigTest = false }) {
  const outcome = attempt.diagnosticOutcome || null;
  const testedCompetencies = Object.entries(attempt.competencyScores || {}).filter(
    ([, val]) => val !== null && val !== undefined,
  );
  const evalDims = Object.entries(attempt.evaluationDimensions || {}).filter(
    ([, val]) => val !== null && val !== undefined,
  );

  return (
    <div className="py-12 max-w-[1000px] mx-auto space-y-12">
      <div className="flex items-center justify-between border-b border-rule pb-5">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-[13.5px] text-ink-secondary hover:text-ink cursor-pointer">
          <ArrowLeft className="h-4 w-4" strokeWidth={1.4} />
          <span>Back to Evaluation Hub</span>
        </button>
        <span className="font-index text-[10.5px] uppercase text-ink-muted">
          {attempt.track} · {attempt.difficulty} · {attempt.aiSource === 'gemini' ? 'Gemini review' : 'Automated evaluation'}
        </span>
      </div>

      {/* Hero Summary + Accuracy Ring */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_180px] gap-8 items-center border-b border-rule pb-10">
        <div>
          <SectionKicker index="Evidence Stored" label={attempt.track} className="mb-3" />
          <h1 className="type-display text-ink mb-3">{attempt.title}</h1>
          <p className="type-body-lg text-ink-secondary max-w-[58ch]">
            {attempt.feedbackSummary}
          </p>
        </div>

        <div className="relative h-36 w-36 mx-auto md:ml-auto">
          <svg viewBox="0 0 140 140" className="w-full h-full" fill="none" aria-label={`${attempt.percent}%`}>
            <circle cx="70" cy="70" r="56" stroke="var(--color-rule)" strokeWidth="7" />
            <motion.circle
              cx="70"
              cy="70"
              r="56"
              stroke={attempt.percent >= 75 ? 'var(--color-verdigris)' : 'var(--color-amber)'}
              strokeWidth="7"
              strokeDasharray={2 * Math.PI * 56}
              initial={{ strokeDashoffset: 2 * Math.PI * 56 }}
              animate={{ strokeDashoffset: 2 * Math.PI * 56 * (1 - attempt.percent / 100) }}
              transition={{ duration: 0.9, ease: EDITORIAL_EASE }}
              transform="rotate(-90 70 70)"
            />
            <text x="70" y="76" textAnchor="middle" fontSize="28" fontFamily="var(--font-serif)" fill="var(--color-ink)">
              {attempt.percent}%
            </text>
          </svg>
        </div>
      </div>

      {/* 70% Adaptive Diagnostic Gate Decision */}
      {outcome && (
        <section
          className={`border p-6 md:p-8 space-y-6 ${
            outcome.passedGate
              ? 'border-verdigris bg-verdigris-wash/45'
              : 'border-amber bg-amber-wash/40'
          }`}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-rule pb-4">
            <div>
              <p className={`type-kicker mb-1 ${outcome.passedGate ? 'text-verdigris' : 'text-amber-text'}`}>
                70% Diagnostic Gate · {outcome.passedGate ? 'Benchmark Passed' : 'Adaptive Branch Triggered'}
              </p>
              <h2 className="font-editorial text-[26px] text-ink">
                {outcome.passedGate
                  ? 'Ready to advance on your personalized roadmap.'
                  : 'Big Mastery Test + Remediation Roadmap unlocked.'}
              </h2>
            </div>
            <span className="font-index text-[14px] text-ink tabular-nums">
              {attempt.percent}% / {outcome.threshold}% target
            </span>
          </div>

          <p className="text-[14.5px] leading-relaxed text-ink-secondary">{outcome.summaryMessage}</p>

          {/* Branch A: Big Mastery Test on topics answered right (< 70%) */}
          {outcome.bigTestRecommended && (
            <div className="border border-rule bg-paper-elevated p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="type-kicker text-verdigris mb-1">Topics Answered Correctly</p>
                <p className="text-[14px] text-ink font-medium mb-1">
                  {outcome.bigTestTopics.join(' · ')}
                </p>
                <p className="text-[13px] text-ink-secondary">
                  Take an 8-question comprehensive Big Mastery Test to verify depth across the topics you got right.
                </p>
              </div>
              {onStartBigTest && (
                <Button
                  variant="primary"
                  size="md"
                  disabled={busyBigTest}
                  onClick={() => onStartBigTest(outcome.bigTestTopics)}
                  className="shrink-0"
                >
                  <span>{busyBigTest ? 'Preparing Big Test…' : 'Start Big Mastery Test'}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              )}
            </div>
          )}

          {/* Branch B: Personalized step-by-step learning roadmap for missed topics */}
          {outcome.learningRoadmap?.length > 0 && (
            <div className="space-y-4">
              <p className="type-kicker text-sienna">Your Personalized Roadmap for Missed Topics</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {outcome.learningRoadmap.map((item) => (
                  <div key={item.topic} className="border border-rule bg-paper-elevated p-5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-editorial text-[20px] text-ink">{item.topic}</span>
                      <span className="font-index text-[10px] uppercase text-sienna">{item.priority}</span>
                    </div>
                    <ol className="space-y-1.5 text-[13px] text-ink-secondary list-decimal list-inside">
                      {item.steps.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ol>
                    <div className="pt-1 flex gap-3 text-[12px] font-index uppercase">
                      <Link to={item.actionPath || '/learn'} className="text-amber-text hover:underline">Study in Vault →</Link>
                      <Link to={item.tutorPath || '/tutor'} className="text-verdigris hover:underline">Ask AI Tutor →</Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommended Official Certifications */}
          {outcome.recommendedCertifications?.length > 0 && (
            <div className="space-y-3 border-t border-rule pt-5">
              <p className="type-kicker text-sage">Recommended Official Certifications</p>
              <ul className="divide-y divide-rule-subtle border border-rule bg-paper-elevated">
                {outcome.recommendedCertifications.map((cert) => (
                  <li key={cert.id} className="p-4 flex flex-wrap items-start justify-between gap-3">
                    <div className="max-w-[60ch]">
                      <p className="font-medium text-[14.5px] text-ink">
                        {cert.title}{' '}
                        <span className="font-index text-[10px] uppercase text-ink-muted ml-1.5">{cert.provider} · {cert.difficulty}</span>
                      </p>
                      <p className="text-[13px] text-ink-secondary mt-0.5">{cert.reason}</p>
                    </div>
                    <a
                      href={cert.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-index text-[10.5px] uppercase text-amber-text hover:underline shrink-0"
                    >
                      <span>Official page</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Complexity Report */}
      {attempt.complexityReport?.estimatedTime && (
        <div className="grid grid-cols-1 sm:grid-cols-3 border border-rule bg-paper-elevated divide-y sm:divide-y-0 sm:divide-x divide-rule">
          <div className="p-5">
            <p className="type-kicker text-ink-muted mb-1">Estimated Time</p>
            <p className="font-mono text-[18px] text-ink">{attempt.complexityReport.estimatedTime}</p>
          </div>
          <div className="p-5">
            <p className="type-kicker text-ink-muted mb-1">Estimated Space</p>
            <p className="font-mono text-[18px] text-ink">{attempt.complexityReport.estimatedSpace}</p>
          </div>
          <div className="p-5">
            <p className="type-kicker text-ink-muted mb-1">Sandbox Runtime</p>
            <p className="font-mono text-[18px] text-ink">{attempt.complexityReport.runtimeMs} ms</p>
          </div>
        </div>
      )}

      {/* 4-Dimension Development Breakdown */}
      {evalDims.length > 0 && (
        <div>
          <p className="type-kicker text-ink-muted mb-4">Development Evaluation Dimensions</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 border-y border-rule divide-y sm:divide-y-0 sm:divide-x divide-rule">
            {evalDims.map(([k, val]) => (
              <div key={k} className="p-5">
                <p className="type-kicker text-ink-muted mb-2">{k.replace(/([A-Z])/g, ' $1')}</p>
                <p className="font-editorial text-[32px] text-ink tabular-nums">{val}%</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Updated Competencies */}
      {testedCompetencies.length > 0 && (
        <div>
          <p className="type-kicker text-ink-muted mb-4">Competency Scores Updated</p>
          <div className="flex flex-wrap gap-3">
            {testedCompetencies.map(([k, v]) => (
              <span key={k} className="border border-rule bg-paper-sunken px-4 py-2 font-index text-[12px] text-ink">
                {COMPETENCY_NAMES[k] || k}: <strong className={v >= 75 ? 'text-verdigris' : 'text-amber-text'}>{v}%</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Automated Test Case Results */}
      {attempt.testResults?.length > 0 && (
        <div>
          <p className="type-kicker text-ink-muted mb-4">Automated Test Cases ({attempt.score}/{attempt.total})</p>
          <div className="border-t border-rule divide-y divide-rule-subtle">
            {attempt.testResults.map((t, i) => (
              <div key={i} className="py-4 flex items-start gap-3">
                {t.passed ? (
                  <CheckCircle2 className="h-4.5 w-4.5 text-verdigris shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4.5 w-4.5 text-sienna shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1 text-[13.5px]">
                  <p className="font-medium text-ink">
                    {t.name}
                    {t.isEdgeCase && (
                      <span className="ml-2 font-index text-[10px] uppercase text-amber-text">Edge case</span>
                    )}
                  </p>
                  {t.error && <p className="text-sienna mt-0.5">{t.error}</p>}
                  <p className="font-mono text-[11.5px] text-ink-muted mt-1 truncate">
                    Expected: {JSON.stringify(t.expected)} · Actual: {JSON.stringify(t.actual)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Knowledge Item Breakdown */}
      {attempt.results?.length > 0 && (
        <div>
          <p className="type-kicker text-ink-muted mb-4">Item-by-Item Feedback</p>
          <div className="border-t border-rule divide-y divide-rule-subtle">
            {attempt.results.map((r, i) => (
              <div key={r.questionId || i} className="py-4 flex items-start gap-3">
                {r.correct ? (
                  <CheckCircle2 className="h-4.5 w-4.5 text-verdigris shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4.5 w-4.5 text-sienna shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-index text-[10.5px] uppercase text-ink-muted mb-1">
                    0{i + 1} · {r.type.replace('_', ' ')} · {r.skill}
                  </p>
                  <p className="text-[14.5px] text-ink leading-relaxed">{r.feedback}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Identified Weaknesses */}
      {attempt.weaknesses?.length > 0 && (
        <div className="border-l-2 border-sienna pl-5 py-1">
          <p className="type-kicker text-sienna mb-2">Specific Weaknesses Identified</p>
          <ul className="space-y-1 text-[14px] text-ink-secondary">
            {attempt.weaknesses.map((w, i) => (
              <li key={i}>• {w}</li>
            ))}
          </ul>
        </div>
      )}

      <Button variant="primary" size="lg" onClick={onBack}>
        <span>Return to Evaluation Hub</span>
      </Button>
    </div>
  );
}
