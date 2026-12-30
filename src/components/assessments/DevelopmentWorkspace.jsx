import { ArrowLeft, Play, Send, FileCode2, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { CodeEditorPane } from './CodeEditorPane';

export function DevelopmentWorkspace({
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
  const task = session.payload.task;

  return (
    <div className="min-h-[calc(100vh-52px)] flex flex-col bg-paper text-ink">
      {/* Workbench Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule bg-paper-elevated px-5 md:px-8 h-14 shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-[13px] text-ink-secondary hover:text-ink cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.4} />
            <span className="hidden sm:inline">Exit workbench</span>
          </button>
          <span className="text-rule">|</span>
          <span className="font-editorial text-[19px] text-ink truncate">{task.title}</span>
          <span className="hidden md:inline font-index text-[10px] uppercase px-2 py-0.5 border border-rule text-amber-text">
            {task.featureType} · {task.difficulty}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="secondary" size="sm" disabled={running || submitting} onClick={onRunTests}>
            <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{running ? 'Testing…' : 'Run automated tests'}</span>
          </Button>
          <Button variant="amber" size="sm" disabled={running || submitting} onClick={onSubmit}>
            <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{submitting ? 'Evaluating…' : 'Submit implementation'}</span>
          </Button>
        </div>
      </div>

      {/* Split Implementation Studio */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left Task Brief & Acceptance Criteria */}
        <aside className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-rule overflow-y-auto p-6 md:p-8 space-y-7 bg-paper">
          <div>
            <p className="type-kicker text-amber-text mb-2">Practical Implementation Task</p>
            <h1 className="type-section text-ink mb-3">{task.title}</h1>
            <p className="text-[14.5px] leading-[1.68] text-ink-secondary">{task.brief}</p>
          </div>

          {task.repoContext && (
            <div className="border border-rule bg-paper-sunken p-4 space-y-2.5">
              <div className="flex items-center gap-2 font-index text-[10.5px] uppercase text-ink">
                <FileCode2 className="h-3.5 w-3.5 text-amber-text" strokeWidth={1.4} />
                <span className="truncate">{task.repoContext.repo} · {task.repoContext.path}</span>
              </div>
              <pre className="overflow-x-auto bg-obsidian text-obsidian-ink p-3.5 font-mono text-[11.5px] leading-[1.6]">
                <code>{task.repoContext.excerpt}</code>
              </pre>
            </div>
          )}

          <div className="border-t border-rule pt-5">
            <p className="type-kicker text-ink-muted mb-3">Requirements</p>
            <ol className="space-y-2 text-[14px] leading-relaxed text-ink">
              {task.requirements.map((req, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="font-index text-[10.5px] text-amber-text pt-1 shrink-0">0{i + 1}</span>
                  <span>{req}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="border-t border-rule pt-5">
            <p className="type-kicker text-ink-muted mb-3">Acceptance Criteria</p>
            <ul className="space-y-2 text-[13.5px] text-ink-secondary">
              {task.acceptanceCriteria.map((ac, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-verdigris">✓</span>
                  <span>{ac}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="font-index text-[10.5px] uppercase text-ink-muted border-t border-rule-subtle pt-4">
            Evaluated on: Functionality · Error handling · Code quality · Independence ({task.totalTestCount} tests incl. {task.edgeCaseCount} hidden)
          </p>
        </aside>

        {/* Right Code Editor + Automated Test Results */}
        <div className="lg:col-span-7 flex flex-col bg-obsidian text-obsidian-ink min-h-[540px]">
          <div className="flex-1 p-3 pb-1.5 flex flex-col">
            <CodeEditorPane
              value={code}
              onChange={onCodeChange}
              starterCode={task.starterCode}
              fileLabel={`${task.entryName}.js`}
              onReset={onCodeChange}
            />
          </div>

          <div className="h-[220px] border-t border-obsidian-rule bg-obsidian-soft/50 overflow-y-auto p-4 font-mono text-[12px]">
            <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-obsidian-rule">
              <span className="font-index text-[10.5px] uppercase text-obsidian-ink">
                Automated Verification Suite
              </span>
              {runOutput?.complexityReport && (
                <span className="font-index text-[10px] text-obsidian-muted">
                  {runOutput.results.filter((r) => r.passed).length}/{runOutput.results.length} visible passing · {runOutput.totalRuntimeMs}ms
                </span>
              )}
            </div>

            {!runOutput ? (
              <p className="text-obsidian-muted">
                Implement `{task.entryName}`, then click &quot;Run automated tests&quot; to verify visible scenarios in the isolated sandbox.
              </p>
            ) : runOutput.fatalError ? (
              <p className="text-sienna">{runOutput.fatalError}</p>
            ) : (
              <ul className="space-y-2">
                {runOutput.results.map((r, i) => (
                  <li key={i} className="border border-obsidian-rule bg-obsidian/70 p-2.5 flex items-start gap-2.5">
                    {r.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-verdigris-light shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 text-sienna shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className={r.passed ? 'text-verdigris-light' : 'text-sienna'}>{r.name}</p>
                      {r.error && <p className="text-obsidian-muted mt-0.5">{r.error}</p>}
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
