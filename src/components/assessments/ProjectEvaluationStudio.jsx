import { useEffect, useState } from 'react';
import { Play, Send, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { EditorialTextarea } from '../ui/Input';
import { SectionKicker } from '../ui/Interactive';
import { CodeEditorPane } from './CodeEditorPane';
import {
  fetchProjectsEval,
  runProjectTests,
  submitProjectEvaluation,
} from '../../services/projectDesignApi';

export function ProjectEvaluationStudio() {
  const [tasks, setTasks] = useState([]);
  const [history, setHistory] = useState([]);
  const [activeTaskId, setActiveTaskId] = useState('');
  const [code, setCode] = useState('');
  const [explanation, setExplanation] = useState('');
  const [runOutput, setRunOutput] = useState(null);
  const [latestEval, setLatestEval] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProjectsEval()
      .then((res) => {
        setTasks(res.tasks || []);
        setHistory(res.history || []);
        if (res.tasks?.[0]) {
          setActiveTaskId(res.tasks[0].id);
          setCode(res.tasks[0].starterCode || '');
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  const task = tasks.find((t) => t.id === activeTaskId) || tasks[0];

  const switchTask = (t) => {
    setActiveTaskId(t.id);
    setCode(t.starterCode || '');
    setExplanation('');
    setRunOutput(null);
    setLatestEval(null);
    setError('');
  };

  const handleRun = async () => {
    if (!task) return;
    setBusy('run');
    setError('');
    try {
      setRunOutput(await runProjectTests({ taskId: task.id, code }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  const handleSubmit = async () => {
    if (!task) return;
    setBusy('submit');
    setError('');
    try {
      const res = await submitProjectEvaluation({ taskId: task.id, code, explanation });
      setLatestEval(res.evaluation);
      setHistory((prev) => [res.evaluation, ...prev]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  if (!task) {
    return <p className="py-16 text-center type-kicker text-ink-muted">{error || 'Loading project tasks…'}</p>;
  }

  return (
    <div className="space-y-10 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-6">
        <div>
          <SectionKicker index="Project Evaluation" label="3 Difficulty Tiers · Isolated Sandbox" className="mb-3" />
          <h2 className="type-section text-ink">Independent software builds.</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {tasks.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTask(t)}
              className={`px-3.5 py-2 text-[12px] font-index uppercase border cursor-pointer ${
                t.id === task.id ? 'border-ink bg-ink text-paper' : 'border-rule text-ink-secondary hover:border-ink'
              }`}
            >
              {t.difficulty}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-5 space-y-6">
          <div>
            <p className="font-index text-[10.5px] uppercase text-amber-text mb-1">{task.difficulty}</p>
            <h3 className="font-editorial text-[26px] text-ink mb-2">{task.title}</h3>
            <p className="text-[14.5px] leading-relaxed text-ink-secondary">{task.problemStatement}</p>
          </div>
          <div className="border-t border-rule-subtle pt-4">
            <p className="type-kicker text-ink-muted mb-2">Functional Requirements</p>
            <ul className="space-y-1.5 text-[13.5px] text-ink">
              {task.functionalRequirements.map((r, i) => <li key={i}>• {r}</li>)}
            </ul>
          </div>
          <div className="border-t border-rule-subtle pt-4">
            <p className="type-kicker text-ink-muted mb-2">Technical Constraints</p>
            <ul className="space-y-1 text-[13px] text-ink-secondary">
              {task.technicalConstraints.map((r, i) => <li key={i}>• {r}</li>)}
            </ul>
          </div>
          <div className="border-t border-rule-subtle pt-4">
            <p className="type-kicker text-ink-muted mb-2">Acceptance Criteria</p>
            <ul className="space-y-1 text-[13px] text-verdigris">
              {task.acceptanceCriteria.map((r, i) => <li key={i}>✓ {r}</li>)}
            </ul>
          </div>
        </aside>

        <div className="lg:col-span-7 space-y-5">
          <div className="h-[360px]">
            <CodeEditorPane
              value={code}
              onChange={setCode}
              starterCode={task.starterCode}
              fileLabel={`${task.entryName}.js`}
              onReset={setCode}
            />
          </div>

          <EditorialTextarea
            label="Explain your implementation decisions (compared directly against your submitted code)"
            rows={3}
            placeholder="Describe how you guarded edge cases, structured state/data flow, and what trade-offs you chose…"
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
          />

          {error && (
            <p className="flex items-center gap-2 text-[13px] text-sienna">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" disabled={Boolean(busy)} onClick={handleRun}>
              <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{busy === 'run' ? 'Running sandbox…' : 'Run tests'}</span>
            </Button>
            <Button variant="amber" disabled={Boolean(busy)} onClick={handleSubmit}>
              <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{busy === 'submit' ? 'Evaluating 8 dimensions…' : 'Submit & evaluate'}</span>
            </Button>
          </div>

          {runOutput && !latestEval && (
            <ul className="border border-obsidian-rule bg-obsidian text-obsidian-ink p-4 space-y-2 font-mono text-[12px]">
              {(runOutput.results || []).map((r, i) => (
                <li key={i} className="flex items-start gap-2">
                  {r.passed ? <CheckCircle2 className="h-4 w-4 text-verdigris-light shrink-0" /> : <XCircle className="h-4 w-4 text-sienna shrink-0" />}
                  <span>{r.name}{r.error ? ` — ${r.error}` : ''}</span>
                </li>
              ))}
            </ul>
          )}

          {latestEval && (
            <div className="border border-rule bg-paper-elevated p-6 space-y-5">
              <div className="flex items-baseline justify-between border-b border-rule pb-3">
                <p className="type-kicker text-verdigris">Iteration {latestEval.iteration} Evaluated</p>
                <p className="font-editorial text-[28px] text-ink tabular-nums">{latestEval.overallScore}%</p>
              </div>
              <p className="text-[14px] text-ink-secondary">{latestEval.feedbackSummary}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-index text-[10.5px] uppercase">
                {Object.entries(latestEval.dimensions || {}).map(([k, v]) => (
                  <div key={k} className="border border-rule-subtle bg-paper p-3">
                    <span className="block text-ink-muted mb-1">{k.replace(/([A-Z])/g, ' $1')}</span>
                    <span className={`text-[15px] ${v >= 75 ? 'text-verdigris' : 'text-amber-text'}`}>{v}%</span>
                  </div>
                ))}
              </div>
              {latestEval.securityFindings?.length > 0 && (
                <p className="text-[13px] text-sienna">Security notes: {latestEval.securityFindings.join(' · ')}</p>
              )}
              {latestEval.understandingGaps?.length > 0 && (
                <div className="border-l-2 border-amber pl-4 text-[13px] text-ink-secondary space-y-1">
                  <p className="font-index text-[10px] uppercase text-amber-text">Explanation vs Code Gaps</p>
                  {latestEval.understandingGaps.map((g, i) => <p key={i}>• {g}</p>)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {history.length > 0 && (
        <div className="border-t border-rule pt-8">
          <p className="type-kicker text-ink-muted mb-3">Previous Iterations ({history.length})</p>
          <ul className="divide-y divide-rule-subtle text-[13.5px]">
            {history.slice(0, 5).map((h, i) => (
              <li key={h._id || i} className="py-2.5 flex justify-between">
                <span className="text-ink">{h.title} · Iter {h.iteration} ({h.difficulty})</span>
                <span className="font-index text-verdigris">{h.overallScore}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
