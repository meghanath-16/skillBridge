import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileCode2,
  GitBranch,
  Lock,
  RefreshCw,
  Video,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { EditorialInput, EditorialTextarea } from '../ui/Input';
import {
  analyzeRepository,
  fetchRepoIntelligence,
  generateRepoTest,
  pollBackgroundJob,
  saveGitHubToken,
  submitRepoTest,
} from '../../services/intelligenceApi';

const CATEGORY_LABELS = {
  purpose: 'Why this file exists',
  function_explain: 'Explain this function',
  api_flow: 'Request & data flow',
  approach_rationale: 'Why this approach',
  failure_mode: 'Failure mode impact',
  optimization: 'Optimise or redesign',
};

export function RepositoryIntelligencePanel() {
  const [data, setData] = useState(null);
  const [selectedRepo, setSelectedRepo] = useState('');
  const [manualRepo, setManualRepo] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [showTokenBox, setShowTokenBox] = useState(false);
  const [busyRepo, setBusyRepo] = useState('');
  const [statusMsg, setStatusMsg] = useState(null);

  // 10-question project mastery test state
  const [activeTest, setActiveTest] = useState(null);
  const [answers, setAnswers] = useState({});
  const [testBusy, setTestBusy] = useState('');
  const [testReport, setTestReport] = useState(null);

  const load = () => {
    fetchRepoIntelligence()
      .then((res) => {
        setData(res);
        if (!selectedRepo && res.analyses?.[0]) {
          setSelectedRepo(res.analyses[0].repoFullName);
        }
      })
      .catch((err) => setStatusMsg({ ok: false, text: err.message }));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const normalizeRepoInput = (raw = '') => {
    const cleaned = raw
      .trim()
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/\/+$/, '');
    const parts = cleaned.split('/').filter(Boolean);
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : cleaned;
  };

  const handleAnalyze = async (rawRepo) => {
    const repoFullName = normalizeRepoInput(rawRepo);
    if (!repoFullName || !repoFullName.includes('/')) {
      setStatusMsg({ ok: false, text: 'Enter owner/repo or a full https://github.com/owner/repo link.' });
      return;
    }
    setBusyRepo(repoFullName);
    setStatusMsg(null);
    setActiveTest(null);
    setTestReport(null);
    try {
      const res = await analyzeRepository(repoFullName);
      if (res.mode === 'bullmq_queued' && res.jobId) {
        setStatusMsg({ ok: true, text: `Analyzing ${repoFullName} in the background…` });
        let settled = false;
        for (let attempt = 0; attempt < 30; attempt += 1) {
          await new Promise((r) => setTimeout(r, 1500));
          const jobWrap = await pollBackgroundJob(res.jobId).catch(() => null);
          const job = jobWrap?.job;
          if (!job) continue;
          if (job.status === 'completed') {
            setStatusMsg({
              ok: true,
              text: `Analyzed ${repoFullName} (${job.incrementalStats?.analyzedFiles ?? 0} file(s) inspected). Ready for your 10-question project test.`,
            });
            setSelectedRepo(repoFullName);
            load();
            settled = true;
            break;
          }
          if (job.status === 'failed') {
            setStatusMsg({ ok: false, text: job.error || `Analysis failed for ${repoFullName}.` });
            settled = true;
            break;
          }
        }
        if (!settled) {
          setStatusMsg({ ok: false, text: 'Still finishing analysis. Refresh shortly.' });
        }
      } else {
        setStatusMsg({
          ok: true,
          text: `Analyzed ${repoFullName} (${res.incrementalStats?.analyzedFiles ?? 0} file(s) inspected). Ready for your 10-question project test.`,
        });
        setSelectedRepo(repoFullName);
        load();
      }
    } catch (err) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setBusyRepo('');
    }
  };

  const handleSaveToken = async (e) => {
    e.preventDefault();
    try {
      await saveGitHubToken(tokenInput);
      setTokenInput('');
      setShowTokenBox(false);
      setStatusMsg({ ok: true, text: 'GitHub access token saved securely.' });
      load();
    } catch (err) {
      setStatusMsg({ ok: false, text: err.message });
    }
  };

  const handleStartTest = async (repoFullName) => {
    setTestBusy('gen');
    setStatusMsg(null);
    setTestReport(null);
    setAnswers({});
    try {
      const test = await generateRepoTest(repoFullName);
      setActiveTest(test);
    } catch (err) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setTestBusy('');
    }
  };

  const handleSubmitTest = async (e) => {
    e.preventDefault();
    if (!activeTest) return;
    setTestBusy('submit');
    setStatusMsg(null);
    try {
      const res = await submitRepoTest({ sessionId: activeTest.sessionId, answers });
      setTestReport(res);
      setActiveTest(null);
    } catch (err) {
      setStatusMsg({ ok: false, text: err.message });
    } finally {
      setTestBusy('');
    }
  };

  const activeAnalysis =
    data?.analyses?.find((a) => a.repoFullName === selectedRepo) || data?.analyses?.[0] || null;
  const answeredCount = activeTest
    ? activeTest.questions.filter((q) => String(answers[q.id] || '').trim().length > 0).length
    : 0;

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
        <div>
          <h2 className="type-section text-ink">Repository Analysis &amp; 10-Question Build Review</h2>
          <p className="text-[13.5px] text-ink-secondary mt-1">
            Inspect any public repository and verify how it was built with mixed multiple-choice and written questions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowTokenBox((v) => !v)}
          className="inline-flex items-center gap-1.5 font-index text-[10.5px] uppercase text-ink-secondary hover:text-ink cursor-pointer"
        >
          <Lock className="h-3.5 w-3.5" strokeWidth={1.4} />
          <span>{data?.tokenConnected ? 'Private access enabled' : 'Add access token (private repos)'}</span>
        </button>
      </div>

      {showTokenBox && (
        <form onSubmit={handleSaveToken} className="border border-rule bg-paper-sunken p-5 flex flex-col sm:flex-row sm:items-end gap-4">
          <EditorialInput
            label="Optional GitHub access token (stored privately & encrypted)"
            type="password"
            placeholder="Paste token (leave blank to remove)"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
          />
          <Button type="submit" variant="primary" size="sm">
            Save securely
          </Button>
        </form>
      )}

      {/* Repository Selector */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <EditorialInput
            label="Repository (owner/repo or GitHub link)"
            placeholder="e.g., vercel/swr or https://github.com/your-handle/my-project"
            value={manualRepo}
            onChange={(e) => setManualRepo(e.target.value)}
          />
          <Button
            variant="primary"
            disabled={Boolean(busyRepo) || !manualRepo.includes('/')}
            onClick={() => handleAnalyze(manualRepo.trim())}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busyRepo ? 'animate-spin' : ''}`} strokeWidth={1.5} />
            <span>{busyRepo ? 'Analyzing…' : 'Analyze repository'}</span>
          </Button>
        </div>

        {data?.availableRepos?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {data.availableRepos.map((repo) => (
              <button
                key={repo.fullName}
                type="button"
                disabled={Boolean(busyRepo)}
                onClick={() => handleAnalyze(repo.fullName)}
                className="inline-flex items-center gap-2 border border-rule bg-paper-elevated px-3 py-1.5 text-[12.5px] text-ink hover:border-amber cursor-pointer transition-colors"
              >
                <GitBranch className="h-3 w-3 text-ink-muted" strokeWidth={1.4} />
                <span>{repo.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {statusMsg && (
        <p className={`flex items-center gap-2 text-[13.5px] ${statusMsg.ok ? 'text-verdigris' : 'text-sienna'}`}>
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </p>
      )}

      {/* Saved Analyses Switcher */}
      {data?.analyses?.length > 1 && !activeTest && !testReport && (
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <span className="font-index text-[10px] uppercase text-ink-muted mr-1">Analyzed projects:</span>
          {data.analyses.map((a) => (
            <button
              key={a.repoFullName}
              type="button"
              onClick={() => setSelectedRepo(a.repoFullName)}
              className={`px-3 py-1 text-[12px] border rounded-[2px] cursor-pointer transition-colors ${
                activeAnalysis?.repoFullName === a.repoFullName
                  ? 'border-ink bg-ink text-paper'
                  : 'border-rule bg-paper-elevated text-ink-secondary hover:border-amber'
              }`}
            >
              {a.repoFullName}
            </button>
          ))}
        </div>
      )}

      {/* 10-QUESTION TEST REPORT: Pinpointed Weak Points */}
      {testReport && (
        <section className="border border-rule border-t-2 border-t-amber bg-paper-elevated p-6 md:p-8 space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-rule pb-5">
            <div>
              <p className="type-kicker text-amber-text mb-1">10-Question Project Test Report</p>
              <h3 className="type-section text-ink">{testReport.attempt?.title}</h3>
              <p className="text-[14.5px] text-ink-secondary mt-2 max-w-[60ch]">
                {testReport.attempt?.feedbackSummary}
              </p>
            </div>
            <div className="text-right">
              <p className="font-editorial text-[40px] leading-none text-ink tabular-nums">
                {testReport.attempt?.score}/{testReport.attempt?.total}
              </p>
              <p className={`font-index text-[12px] mt-1 ${testReport.attempt?.percent >= 70 ? 'text-verdigris' : 'text-sienna'}`}>
                {testReport.attempt?.percent}% average
              </p>
            </div>
          </div>

          {/* Dimension Mastery Bars */}
          <div>
            <p className="type-kicker text-ink-muted mb-4">Where You Stand Across Every Area</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
              {(testReport.dimensionScores || []).map((d) => (
                <div key={d.dimension}>
                  <div className="flex justify-between text-[13.5px] mb-1">
                    <span className="text-ink font-medium">{d.dimension}</span>
                    <span className={`font-index text-[11.5px] ${d.score >= 70 ? 'text-verdigris' : d.score >= 45 ? 'text-amber-text' : 'text-sienna'}`}>
                      {d.score}%
                    </span>
                  </div>
                  <div className="relative h-2.5 bg-paper-sunken border border-rule-subtle">
                    <div
                      className={`h-full ${d.score >= 70 ? 'bg-verdigris' : d.score >= 45 ? 'bg-amber' : 'bg-sienna'}`}
                      style={{ width: `${d.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Exact Specific Points You Lack */}
          {testReport.specificWeakPoints?.length > 0 ? (
            <div className="space-y-4">
              <p className="type-kicker text-sienna">Exact Points You Lack &amp; How to Close Them</p>
              <div className="space-y-3">
                {testReport.specificWeakPoints.map((wp, i) => (
                  <div key={i} className="border border-rule border-l-2 border-l-sienna bg-paper p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-[14.5px] text-ink">
                        {wp.questionLabel} · {wp.dimension}
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted">{wp.filePath}</span>
                    </div>
                    <p className="text-[13.5px] text-ink-secondary">{wp.gap}</p>
                    {wp.resources?.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {wp.resources.map((r, ri) => (
                          <a
                            key={ri}
                            href={r.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 border border-rule bg-paper-elevated px-2.5 py-1 text-[12px] text-ink hover:border-amber transition-colors"
                          >
                            {r.kind === 'video' ? <Video className="h-3 w-3 text-sienna" /> : <BookOpen className="h-3 w-3 text-amber-text" />}
                            <span>{r.title}</span>
                            <ExternalLink className="h-3 w-3 text-ink-muted" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="flex items-center gap-2 text-verdigris font-medium text-[15px]">
              <CheckCircle2 className="h-5 w-5" />
              <span>You demonstrated solid mastery across every single dimension tested.</span>
            </p>
          )}

          {/* Question-by-question feedback */}
          <div className="border-t border-rule pt-6 space-y-3">
            <p className="type-kicker text-ink-muted">Full Feedback (All 10 Questions)</p>
            <ul className="divide-y divide-rule-subtle">
              {(testReport.attempt?.results || []).map((r, idx) => (
                <li key={r.questionId || idx} className="py-3 flex items-start gap-3 text-[13.5px]">
                  {r.correct ? (
                    <CheckCircle2 className="h-4 w-4 text-verdigris shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-sienna shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-index text-[10px] uppercase text-ink-muted">
                      Q{r.indexLabel || idx + 1} · {r.dimension || r.skill} · {r.format === 'text' ? 'Written answer' : 'Options'} · {r.scorePct ?? (r.correct ? 100 : 0)}%
                    </p>
                    <p className="text-ink mt-0.5">{r.feedback}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setTestReport(null)}>
              Back to repository overview
            </Button>
            <Button variant="primary" onClick={() => handleStartTest(activeAnalysis?.repoFullName)}>
              Retake fresh 10-question test
            </Button>
          </div>
        </section>
      )}

      {/* ACTIVE 10-QUESTION MIXED TEST WORKSPACE */}
      {activeTest && (
        <form onSubmit={handleSubmitTest} className="space-y-7 border border-rule border-t-2 border-t-amber bg-paper-elevated p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-5">
            <div>
              <p className="type-kicker text-amber-text mb-1">10-Question Build Review</p>
              <h3 className="type-section text-ink">{activeTest.title}</h3>
              <p className="text-[13.5px] text-ink-secondary mt-1">
                Mix of multiple-choice options and short written explanations covering architecture, flow, debugging, security, and scaling.
              </p>
            </div>
            <span className="font-index text-[12px] text-ink bg-paper-sunken border border-rule px-3 py-1.5">
              Answered {answeredCount}/10
            </span>
          </div>

          <div className="space-y-8">
            {activeTest.questions.map((q) => (
              <div key={q.id} className="border-b border-rule-subtle pb-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-index text-[10.5px] uppercase text-amber-text">
                    Question {q.indexLabel} · {q.dimension} · {q.format === 'text' ? 'Written response' : 'Select best option'}
                  </span>
                  {q.filePath && (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted">
                      <FileCode2 className="h-3 w-3" />
                      {q.filePath}
                    </span>
                  )}
                </div>

                <p className="font-editorial text-[20px] leading-snug text-ink">{q.prompt}</p>

                {q.codeSnippet && (
                  <pre className="overflow-x-auto bg-obsidian text-obsidian-ink p-4 font-mono text-[12px] leading-[1.6]">
                    <code>{q.codeSnippet}</code>
                  </pre>
                )}

                {q.format === 'mcq' ? (
                  <div className="space-y-2.5">
                    {(q.options || []).map((opt) => {
                      const picked = answers[q.id] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                          className={`w-full text-left px-4 py-3 border rounded-[3px] text-[14px] flex items-start gap-3 cursor-pointer transition-colors ${
                            picked
                              ? 'border-amber bg-amber-wash/55 text-ink font-medium'
                              : 'border-rule bg-paper hover:border-ink text-ink-secondary'
                          }`}
                        >
                          <span className="font-index text-[11px] uppercase text-amber-text mt-0.5">{opt.id}</span>
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <EditorialTextarea
                    label="Your written explanation"
                    rows={3}
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Explain clearly in your own words (include edge cases or trade-offs where relevant)…"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <Button type="button" variant="secondary" onClick={() => setActiveTest(null)}>
              Cancel test
            </Button>
            <Button type="submit" variant="amber" size="lg" disabled={testBusy === 'submit'}>
              <span>{testBusy === 'submit' ? 'Analyzing your answers…' : 'Submit 10-question test'}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          </div>
        </form>
      )}

      {/* Active Analysis Report */}
      {!activeTest && !testReport && (activeAnalysis ? (
        <div className="space-y-9 border-t border-rule pt-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="type-kicker text-amber-text mb-1">Analyzed Project Overview</p>
              <h3 className="font-editorial text-[28px] text-ink">{activeAnalysis.repoFullName}</h3>
              <p className="text-[14.5px] text-ink-secondary mt-2 max-w-[64ch]">
                {activeAnalysis.aiSummary}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="amber"
                size="md"
                disabled={Boolean(testBusy)}
                onClick={() => handleStartTest(activeAnalysis.repoFullName)}
              >
                <ClipboardCheck className="h-4 w-4" strokeWidth={1.5} />
                <span>{testBusy === 'gen' ? 'Curating 10 questions…' : 'Take 10-Question Project Test'}</span>
              </Button>
              <Button
                variant="secondary"
                size="md"
                disabled={Boolean(busyRepo)}
                onClick={() => handleAnalyze(activeAnalysis.repoFullName)}
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.4} />
                <span>Re-analyze</span>
              </Button>
            </div>
          </div>

          <p className="border-l-2 border-rule pl-4 text-[12.5px] italic font-editorial text-ink-muted">
            {activeAnalysis.attributionNote}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 border border-rule bg-paper-elevated divide-x divide-y sm:divide-y-0 divide-rule">
            {[
              ['Total files', activeAnalysis.structureSummary?.totalFiles || 0],
              ['Interface files', activeAnalysis.structureSummary?.frontendComponents?.length || 0],
              ['Routes & services', (activeAnalysis.structureSummary?.backendRoutes?.length || 0) + (activeAnalysis.structureSummary?.services?.length || 0)],
              ['Data & security', (activeAnalysis.structureSummary?.databaseSchemas?.length || 0) + (activeAnalysis.structureSummary?.authModules?.length || 0)],
            ].map(([label, val]) => (
              <div key={label} className="p-4">
                <p className="type-kicker text-ink-muted mb-1">{label}</p>
                <p className="font-editorial text-[28px] text-ink tabular-nums">{val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="type-kicker text-ink-muted mb-2.5">Libraries &amp; Languages</p>
              <p className="text-[14px] text-ink leading-relaxed">
                {activeAnalysis.frameworks?.join(' · ') || activeAnalysis.languages?.join(' · ') || 'None detected'}
              </p>
            </div>
            <div>
              <p className="type-kicker text-ink-muted mb-2.5">Architectural Patterns</p>
              <p className="text-[14px] text-ink leading-relaxed">
                {activeAnalysis.architecturalPatterns?.join(' · ') || 'Single-layer layout'}
              </p>
            </div>
          </div>

          {activeAnalysis.relationships?.length > 0 && (
            <div>
              <p className="type-kicker text-ink-muted mb-3">Module Connections ({activeAnalysis.relationships.length})</p>
              <ul className="border-t border-rule divide-y divide-rule-subtle max-h-[220px] overflow-y-auto font-mono text-[11.5px]">
                {activeAnalysis.relationships.slice(0, 14).map((rel, i) => (
                  <li key={i} className="py-2 flex flex-wrap gap-2 text-ink-secondary">
                    <span className="text-ink">{rel.from}</span>
                    <span className="text-amber-text">→ uses →</span>
                    <span>{rel.to}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="type-kicker text-ink-muted mb-3">Skill Evidence Found in Project</p>
            <div className="border-t border-rule divide-y divide-rule-subtle">
              {(activeAnalysis.skillEvidence || []).slice(0, 12).map((se) => (
                <div key={se.skill} className="py-3.5 flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <span className="font-medium text-[14.5px] text-ink mr-2.5">{se.skill}</span>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {se.references?.[0]?.filePath}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-index text-[10px] uppercase">
                    <span className="text-ink-muted">{se.complexity}</span>
                    <span className={`px-2 py-0.5 border ${se.evidenceState === 'implemented' ? 'border-verdigris text-verdigris bg-verdigris-wash' : 'border-rule text-ink-muted'}`}>
                      {se.evidenceState.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="type-kicker text-amber-text mb-4">Quick Discussion Prompts</p>
            <div className="space-y-4">
              {(activeAnalysis.questions || []).map((q) => (
                <div key={q.id} className="border border-rule bg-paper-elevated p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-index text-[10.5px] uppercase text-amber-text">
                      {CATEGORY_LABELS[q.category] || q.category}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-muted">
                      <FileCode2 className="h-3 w-3" />
                      {q.filePath}
                    </span>
                  </div>
                  <p className="font-editorial text-[19px] leading-snug text-ink">{q.prompt}</p>
                  {q.codeRef && (
                    <pre className="overflow-x-auto bg-obsidian text-obsidian-ink p-3 font-mono text-[11px] leading-[1.6]">
                      <code>{q.codeRef}</code>
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <p className="font-editorial italic text-[18px] text-ink-muted py-6">
          Enter any public <span className="font-mono not-italic text-[14px]">owner/repo</span> or GitHub link above to inspect how it was built and launch your 10-question mastery test.
        </p>
      ))}
    </div>
  );
}
