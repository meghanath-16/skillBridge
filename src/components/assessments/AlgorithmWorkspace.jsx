import { ArrowLeft, Play, Send, Terminal, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { CodeEditorPane } from './CodeEditorPane';

export function AlgorithmWorkspace({
  session,
  code,
  onCodeChange,
  running,
  submitting,
  runOutput,
  onRunTests,
  onSubmit,
  onExit,
}) {
  const problem = session.payload.problem;

  return (
    <div className="min-h-[calc(100vh-52px)] flex flex-col bg-obsidian text-obsidian-ink">
      {/* IDE Top Command Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-obsidian-rule bg-obsidian-soft px-5 h-12 shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-[12.5px] text-obsidian-muted hover:text-obsidian-ink cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.4} />
            <span className="hidden sm:inline">Exit IDE</span>
          </button>
          <span className="text-obsidian-rule" aria-hidden="true">|</span>
          <span className="font-editorial text-[17px] text-obsidian-ink truncate">{problem.title}</span>
          <span className="hidden md:inline font-index text-[10px] uppercase px-2 py-0.5 border border-obsidian-rule text-amber-glow">
            {problem.difficulty} · {problem.topic}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="inverted-outline"
            size="sm"
            disabled={running || submitting}
            onClick={onRunTests}
          >
            <Play className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{running ? 'Running…' : 'Run tests'}</span>
          </Button>
          <Button
            variant="amber"
            size="sm"
            disabled={running || submitting}
            onClick={onSubmit}
          >
            <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{submitting ? 'Evaluating…' : 'Submit solution'}</span>
          </Button>
        </div>
      </div>

      {/* Professional Split Developer Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left Problem Specification */}
        <aside className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-obsidian-rule overflow-y-auto p-6 space-y-7">
          {session.payload.sourceRefs?.[0] && (
            <p className="font-index text-[10.5px] uppercase text-verdigris-light">
              Calibrated from {session.payload.sourceRefs[0].label}
            </p>
          )}

          <div>
            <h1 className="font-editorial text-[28px] leading-tight text-obsidian-ink mb-3">
              {problem.title}
            </h1>
            <p className="text-[14.5px] leading-[1.7] text-obsidian-muted">
              {problem.statement}
            </p>
          </div>

          <div className="space-y-3 border-t border-obsidian-rule pt-5">
            <p className="font-index text-[10.5px] uppercase text-obsidian-muted">Examples</p>
            {problem.examples.map((ex, i) => (
              <div key={i} className="border border-obsidian-rule bg-obsidian-soft/60 p-3.5 font-mono text-[12px] space-y-1">
                <p className="text-obsidian-muted">Input: <span className="text-obsidian-ink">{ex.input}</span></p>
                <p className="text-obsidian-muted">Output: <span className="text-amber-glow">{ex.output}</span></p>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-obsidian-rule pt-5">
            <p className="font-index text-[10.5px] uppercase text-obsidian-muted">Constraints</p>
            <ul className="space-y-1.5 text-[13.5px] text-obsidian-muted">
              {problem.constraints.map((c) => (
                <li key={c}>• {c}</li>
              ))}
            </ul>
          </div>

          <p className="font-index text-[10.5px] uppercase text-obsidian-muted border-t border-obsidian-rule pt-4">
            {problem.totalTestCount} total tests ({problem.edgeCaseCount} hidden edge cases evaluated on submit)
          </p>
        </aside>

        {/* Right Upper Editor + Lower Console */}
        <div className="lg:col-span-7 flex flex-col min-h-[540px]">
          <div className="flex-1 p-3 pb-1.5 flex flex-col">
            <CodeEditorPane
              value={code}
              onChange={onCodeChange}
              starterCode={problem.starterCode}
              fileLabel={`${problem.entryName}.js`}
              onReset={onCodeChange}
            />
          </div>

          {/* Test Runner Console */}
          <div className="h-[230px] border-t border-obsidian-rule bg-obsidian-soft/50 overflow-y-auto p-4 font-mono text-[12px]">
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-obsidian-rule">
              <span className="inline-flex items-center gap-2 font-index text-[10.5px] uppercase text-obsidian-ink">
                <Terminal className="h-3.5 w-3.5 text-amber-glow" strokeWidth={1.5} />
                <span>Isolated Sandbox Output</span>
              </span>
              {runOutput?.complexityReport && (
                <span className="font-index text-[10px] text-obsidian-muted">
                  Time: {runOutput.complexityReport.estimatedTime} · Space: {runOutput.complexityReport.estimatedSpace} · {runOutput.totalRuntimeMs}ms
                </span>
              )}
            </div>

            {!runOutput ? (
              <p className="text-obsidian-muted">
                Click &quot;Run tests&quot; to check visible cases in the protected runner, or &quot;Submit solution&quot; to evaluate hidden edge cases and complexity.
              </p>
            ) : runOutput.fatalError ? (
              <p className="text-sienna">{runOutput.fatalError}</p>
            ) : (
              <ul className="space-y-2.5">
                {runOutput.results.map((r, i) => (
                  <li key={i} className="border border-obsidian-rule bg-obsidian/70 p-3 flex items-start gap-2.5">
                    {r.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-verdigris-light shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 text-sienna shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className={r.passed ? 'text-verdigris-light' : 'text-sienna'}>
                        {r.name} · {r.durationMs}ms
                      </p>
                      <p className="text-obsidian-muted truncate">Input: {JSON.stringify(r.input)}</p>
                      <p className="text-obsidian-muted truncate">
                        Expected: <span className="text-obsidian-ink">{JSON.stringify(r.expected)}</span> · Actual:{' '}
                        <span className={r.passed ? 'text-verdigris-light' : 'text-amber-glow'}>
                          {JSON.stringify(r.actual)}
                        </span>
                      </p>
                      {r.error && <p className="text-sienna">{r.error}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
