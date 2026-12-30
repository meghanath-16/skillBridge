import { useState } from 'react';
import { ArrowRight, Code2, Github, Layers, BookOpen, Trash2, Upload, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { EditorialInput, EditorialTextarea } from '../ui/Input';
import { SectionKicker, SegmentedTabs } from '../ui/Interactive';

const COMPETENCY_META = [
  { key: 'conceptual', label: 'Conceptual understanding' },
  { key: 'codeComprehension', label: 'Code comprehension' },
  { key: 'dsa', label: 'DSA & complexity' },
  { key: 'implementation', label: 'Practical implementation' },
  { key: 'debugging', label: 'Debugging & edge guards' },
  { key: 'architecture', label: 'Architecture & quality' },
];

const TIER_META = {
  verified: { label: 'Independently verified', cls: 'text-verdigris bg-verdigris-wash border-verdigris' },
  demonstrated: { label: 'Demonstrated', cls: 'text-amber-text bg-amber-wash border-amber' },
  detected: { label: 'Detected only', cls: 'text-ink-muted bg-paper-sunken border-rule' },
};

export function EvaluationOverview({
  overview,
  busyAction,
  onConnectGitHub,
  onConnectLeetCode,
  onUploadMaterial,
  onDeleteMaterial,
  onStartTrack,
  onInspectAttempt,
}) {
  const [sourceTab, setSourceTab] = useState('github');
  const [ghInput, setGhInput] = useState(overview.github?.username || '');
  const [lcInput, setLcInput] = useState(overview.leetcode?.username || '');
  const [matTitle, setMatTitle] = useState('');
  const [matFile, setMatFile] = useState('');
  const [matContent, setMatContent] = useState('');
  const [sourceMsg, setSourceMsg] = useState(null);
  const [skillTierFilter, setSkillTierFilter] = useState('all');

  const comps = overview.competencyProfile?.competencies || {};
  const rec = overview.recommendedDifficulty || {};
  const weakList = overview.competencyProfile?.weaknesses || [];
  const evidenceSkills = (overview.evidenceSkills || []).filter((s) =>
    skillTierFilter === 'all' ? true : s.tier === skillTierFilter,
  );

  const handleGitHub = async (e) => {
    e.preventDefault();
    setSourceMsg(null);
    try {
      await onConnectGitHub(ghInput);
      setSourceMsg({ ok: true, text: 'GitHub repositories & source files synced.' });
    } catch (err) {
      setSourceMsg({ ok: false, text: err.message });
    }
  };

  const handleLeetCode = async (e) => {
    e.preventDefault();
    setSourceMsg(null);
    try {
      await onConnectLeetCode(lcInput);
      setSourceMsg({ ok: true, text: 'LeetCode profile & topic profile synced.' });
    } catch (err) {
      setSourceMsg({ ok: false, text: err.message });
    }
  };

  const handleMaterialFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMatFile(file.name);
    if (!matTitle) setMatTitle(file.name.replace(/\.[^.]+$/, ''));
    if (file.size < 120000) {
      const text = await file.text();
      setMatContent(text.slice(0, 11500));
    }
  };

  const handleSaveMaterial = async (e) => {
    e.preventDefault();
    setSourceMsg(null);
    try {
      await onUploadMaterial({ title: matTitle, filename: matFile, content: matContent });
      setMatTitle('');
      setMatFile('');
      setMatContent('');
      setSourceMsg({ ok: true, text: 'Learning material saved.' });
    } catch (err) {
      setSourceMsg({ ok: false, text: err.message });
    }
  };

  const tracks = [
    {
      id: 'knowledge',
      icon: BookOpen,
      numeral: '01',
      title: 'Knowledge Assessment',
      difficulty: rec.knowledge || 'foundational',
      desc: 'Adaptive MCQs, output prediction, debugging, code comprehension, and conceptual writing grounded directly in your connected GitHub source files & uploaded materials.',
      meta: `${overview.github?.repositories?.length || 0} repos · ${overview.learningMaterials?.length || 0} materials connected`,
      cta: 'Launch knowledge check',
    },
    {
      id: 'algorithm',
      icon: Code2,
      numeral: '02',
      title: 'Algorithm Assessment',
      difficulty: rec.algorithm || 'foundational',
      desc: 'Adaptive DSA workspace with automated code execution, visible and hidden edge-case tests, runtime timing, and complexity feedback.',
      meta: overview.leetcode?.username
        ? `@${overview.leetcode.username} · ${overview.leetcode.totalSolved} solved`
        : 'Connect LeetCode to calibrate automatically',
      cta: 'Open algorithm IDE',
    },
    {
      id: 'development',
      icon: Layers,
      numeral: '03',
      title: 'Development Assessment',
      difficulty: rec.development || 'foundational',
      desc: 'Practical engineering implementation task (not a quiz). Build real features with requirements, acceptance criteria, isolated automated tests, and 4-dimension evaluation.',
      meta: 'Tests functionality, error handling, quality & independence',
      cta: 'Enter dev workbench',
    },
  ];

  return (
    <div className="space-y-16 pt-12 pb-20">
      {/* Header */}
      <section className="border-b border-rule pb-10">
        <SectionKicker index="Evaluation System" label="Evidence-Based Proficiency" className="mb-4" />
        <h1 className="type-display text-ink max-w-[22ch] mb-4">
          Prove capability through real code, not checkboxes.
        </h1>
        <p className="type-body-lg text-ink-secondary max-w-[60ch]">
          Connect your GitHub repositories, LeetCode profile, and study notes so every evaluation tests real source context inside an isolated execution sandbox.
        </p>
      </section>

      {/* Three Distinct Track Launchers — Asymmetric Hairline Broadsheet */}
      <section className="grid grid-cols-1 lg:grid-cols-3 border-b border-rule">
        {tracks.map((tr, i) => {
          const Icon = tr.icon;
          const isBusy = busyAction === `gen_${tr.id}`;
          return (
            <article
              key={tr.id}
              className={`py-9 flex flex-col justify-between gap-8 ${
                i > 0 ? 'lg:border-l border-rule lg:pl-9' : ''
              } ${i < 2 ? 'lg:pr-9 border-b lg:border-b-0 border-rule' : ''}`}
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <span className="inline-flex items-center gap-2 font-index text-[11px] uppercase text-amber-text">
                    <Icon className="h-4 w-4" strokeWidth={1.4} />
                    <span>{tr.numeral} · {tr.difficulty}</span>
                  </span>
                </div>
                <h2 className="font-editorial text-[28px] leading-tight text-ink mb-3">
                  {tr.title}
                </h2>
                <p className="text-[14.5px] leading-relaxed text-ink-secondary mb-5">
                  {tr.desc}
                </p>
                <p className="font-index text-[10.5px] uppercase text-ink-muted">
                  {tr.meta}
                </p>
              </div>
              <Button
                variant={i === 1 ? 'primary' : 'secondary'}
                size="lg"
                disabled={Boolean(busyAction)}
                onClick={() => onStartTrack(tr.id)}
                className="w-full justify-between"
              >
                <span>{isBusy ? 'Generating session…' : tr.cta}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </article>
          );
        })}
      </section>

      {/* Connected Evidence Sources Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 border-b border-rule pb-16">
        <div className="lg:col-span-4">
          <SectionKicker index="Sources" label="Ground your questions" className="mb-4" />
          <h2 className="type-section text-ink mb-3">Connected evidence sources</h2>
          <p className="type-body text-ink-secondary">
            Real public GitHub files, LeetCode history, and uploaded notes feed directly into adaptive generation and skill detection.
          </p>
        </div>

        <div className="lg:col-span-8 border border-rule bg-paper-elevated p-6 sm:p-8">
          <SegmentedTabs
            layoutId="eval-source-tabs"
            activeId={sourceTab}
            onChange={(id) => {
              setSourceTab(id);
              setSourceMsg(null);
            }}
            tabs={[
              { id: 'github', label: `GitHub (${overview.github?.repositories?.length || 0})` },
              { id: 'leetcode', label: overview.leetcode?.username ? `LeetCode (@${overview.leetcode.username})` : 'LeetCode' },
              { id: 'materials', label: `Materials (${overview.learningMaterials?.length || 0})` },
            ]}
            className="mb-6"
          />

          {sourceTab === 'github' && (
            <div className="space-y-6">
              <form onSubmit={handleGitHub} className="flex flex-col sm:flex-row sm:items-end gap-4">
                <EditorialInput
                  label="GitHub username"
                  placeholder="e.g., octocat or torvalds"
                  value={ghInput}
                  onChange={(e) => setGhInput(e.target.value)}
                  required
                />
                <Button type="submit" variant="primary" disabled={busyAction === 'github'}>
                  <Github className="h-4 w-4" strokeWidth={1.4} />
                  <span>{busyAction === 'github' ? 'Syncing…' : 'Sync repos'}</span>
                </Button>
              </form>

              {overview.github?.repositories?.length > 0 && (
                <ul className="divide-y divide-rule-subtle border-t border-rule">
                  {overview.github.repositories.map((repo) => (
                    <li key={repo.fullName} className="py-3.5 flex flex-wrap justify-between gap-2 text-[14px]">
                      <div>
                        <a href={repo.htmlUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-ink hover:underline">
                          {repo.fullName}
                        </a>
                        <p className="text-[12.5px] text-ink-secondary">
                          {repo.files?.length || 0} source files indexed · {(repo.detectedTech || []).join(', ') || repo.language || 'Code'}
                        </p>
                      </div>
                      <span className="font-index text-[10.5px] uppercase text-verdigris">Connected</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {sourceTab === 'leetcode' && (
            <div className="space-y-6">
              <form onSubmit={handleLeetCode} className="flex flex-col sm:flex-row sm:items-end gap-4">
                <EditorialInput
                  label="LeetCode username"
                  placeholder="Public LeetCode handle"
                  value={lcInput}
                  onChange={(e) => setLcInput(e.target.value)}
                  required
                />
                <Button type="submit" variant="primary" disabled={busyAction === 'leetcode'}>
                  <span>{busyAction === 'leetcode' ? 'Syncing…' : 'Sync profile'}</span>
                </Button>
              </form>

              {overview.leetcode?.username && (
                <div className="border-t border-rule pt-5 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                      ['Total', overview.leetcode.totalSolved, 'text-ink'],
                      ['Easy', overview.leetcode.easySolved, 'text-verdigris'],
                      ['Medium', overview.leetcode.mediumSolved, 'text-amber-text'],
                      ['Hard', overview.leetcode.hardSolved, 'text-sienna'],
                    ].map(([lbl, val, cls]) => (
                      <div key={lbl} className="border border-rule-subtle bg-paper p-3.5">
                        <p className="type-kicker text-ink-muted">{lbl}</p>
                        <p className={`font-editorial text-[26px] leading-tight mt-1 tabular-nums ${cls}`}>{val}</p>
                      </div>
                    ))}
                  </div>
                  {overview.leetcode.weakTopics?.length > 0 && (
                    <p className="text-[13px] text-ink-secondary">
                      <span className="font-index text-[10.5px] uppercase text-sienna mr-2">Focus topics</span>
                      {overview.leetcode.weakTopics.join(' · ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {sourceTab === 'materials' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveMaterial} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <EditorialInput
                    label="Material title"
                    placeholder="e.g., System Design & Study Notes"
                    value={matTitle}
                    onChange={(e) => setMatTitle(e.target.value)}
                    required
                  />
                  <label className="inline-flex items-center gap-2 border border-rule bg-paper px-3.5 py-2.5 text-[12.5px] text-ink-secondary hover:border-ink cursor-pointer">
                    <Upload className="h-3.5 w-3.5" strokeWidth={1.4} />
                    <span className="truncate">{matFile || 'Load .txt / .md file'}</span>
                    <input type="file" accept=".txt,.md,.markdown,.js,.py,.sql" onChange={handleMaterialFile} className="sr-only" />
                  </label>
                </div>
                <EditorialTextarea
                  label="Material content"
                  rows={4}
                  placeholder="Paste lecture notes, documentation excerpts, or code concepts to generate questions from…"
                  value={matContent}
                  onChange={(e) => setMatContent(e.target.value)}
                  required
                />
                <Button type="submit" variant="secondary" disabled={busyAction === 'material'}>
                  <span>{busyAction === 'material' ? 'Saving…' : 'Save learning material'}</span>
                </Button>
              </form>

              {overview.learningMaterials?.length > 0 && (
                <ul className="divide-y divide-rule-subtle border-t border-rule">
                  {overview.learningMaterials.map((m) => (
                    <li key={m.id} className="py-3 flex items-baseline justify-between gap-4">
                      <div>
                        <p className="font-medium text-[14px] text-ink">{m.title}</p>
                        <p className="text-[12px] text-ink-muted">
                          {m.detectedTopics?.join(', ') || 'General notes'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteMaterial(m.id)}
                        aria-label={`Delete ${m.title}`}
                        className="text-ink-muted hover:text-sienna cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.4} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {sourceMsg && (
            <p className={`mt-5 flex items-center gap-2 text-[13px] ${sourceMsg.ok ? 'text-verdigris' : 'text-sienna'}`}>
              {sourceMsg.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
              <span>{sourceMsg.text}</span>
            </p>
          )}
        </div>
      </section>

      {/* Unified 6-Competency Profile & 3-Tier Evidence Skills */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 border-b border-rule pb-16">
        <div className="lg:col-span-6 space-y-6">
          <SectionKicker index="Unified Evaluation" label="Six competencies" />
          <div className="border-t border-rule divide-y divide-rule-subtle">
            {COMPETENCY_META.map((c) => {
              const entry = comps[c.key];
              const score = entry?.score;
              return (
                <div key={c.key} className="py-4">
                  <div className="flex justify-between items-baseline mb-2">
                    <span className="text-[14.5px] font-medium text-ink">{c.label}</span>
                    <span className={`font-index text-[11.5px] uppercase ${score === null || score === undefined ? 'text-ink-muted' : score >= 75 ? 'text-verdigris' : 'text-amber-text'}`}>
                      {score === null || score === undefined ? 'Unassessed' : `${score}% · ${entry.trend.replace('_', ' ')}`}
                    </span>
                  </div>
                  <div className="relative h-3.5 flex items-center" aria-hidden="true">
                    <div className="absolute left-0 right-0 h-px bg-rule" />
                    {score !== null && score !== undefined && (
                      <>
                        <div className={`absolute left-0 h-[3px] ${score >= 75 ? 'bg-verdigris' : 'bg-amber'}`} style={{ width: `${score}%` }} />
                        <span className={`absolute h-2.5 w-2.5 -ml-1 rounded-full ${score >= 75 ? 'bg-verdigris' : 'bg-amber'}`} style={{ left: `${score}%` }} />
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {weakList.length > 0 && (
            <div className="border-l-2 border-sienna pl-4 pt-1">
              <p className="type-kicker text-sienna mb-2">Specific weaknesses flagged</p>
              <ul className="space-y-1 text-[13.5px] text-ink-secondary">
                {weakList.slice(0, 5).map((w, i) => (
                  <li key={i}>• {w.label}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* 3-Tier Evidence Trust Ledger */}
        <div className="lg:col-span-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionKicker index="Skill Evidence" label="Detected vs Verified" />
            <div className="flex gap-2">
              {['all', 'detected', 'demonstrated', 'verified'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSkillTierFilter(t)}
                  className={`font-index text-[10px] uppercase px-2 py-1 border rounded-[2px] cursor-pointer ${
                    skillTierFilter === t ? 'border-ink bg-ink text-paper' : 'border-rule-subtle text-ink-muted hover:text-ink'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-rule divide-y divide-rule-subtle max-h-[380px] overflow-y-auto">
            {evidenceSkills.length > 0 ? evidenceSkills.map((sk) => {
              const meta = TIER_META[sk.tier] || TIER_META.detected;
              return (
                <div key={sk.name} className="py-3.5 flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[14.5px] font-medium text-ink">{sk.name}</p>
                    <p className="text-[12px] text-ink-muted truncate">{(sk.sources || []).join(' · ')}</p>
                  </div>
                  <span className={`font-index text-[10px] uppercase px-2 py-0.5 border rounded-[2px] shrink-0 ${meta.cls}`}>
                    {meta.label}
                  </span>
                </div>
              );
            }) : (
              <p className="py-8 font-editorial italic text-[17px] text-ink-muted">
                No skills sit in this tier yet. Connect GitHub or complete a practical Development evaluation.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Assessment History */}
      <section>
        <p className="type-kicker text-ink-muted mb-4">Assessment History & Stored Evidence</p>
        {overview.attempts?.length > 0 ? (
          <div className="border-t border-rule divide-y divide-rule-subtle">
            {overview.attempts.map((att) => (
              <button
                key={att._id || att.sessionId}
                type="button"
                onClick={() => onInspectAttempt(att)}
                className="flex w-full flex-wrap items-baseline justify-between gap-4 py-4 px-2 -mx-2 text-left hover:bg-paper-sunken/60 transition-colors cursor-pointer"
              >
                <div>
                  <span className="font-index text-[10.5px] uppercase text-amber-text mr-3">
                    {att.track} · {att.difficulty}
                  </span>
                  <span className="font-editorial text-[21px] text-ink">{att.title}</span>
                </div>
                <span className="font-index text-[12px] text-ink-secondary">
                  {att.score}/{att.total} ({att.percent}%)
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="font-editorial italic text-[18px] text-ink-muted">
            No completed evaluations recorded yet — choose any track above to generate your first evidence-backed session.
          </p>
        )}
      </section>
    </div>
  );
}
