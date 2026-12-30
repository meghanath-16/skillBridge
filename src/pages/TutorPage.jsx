import { useEffect, useState } from 'react';
import { Send, Plus, CheckCircle2, Bookmark, FileCode2, ExternalLink, Video, BookOpen } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { SectionKicker, SegmentedTabs } from '../components/ui/Interactive';
import { EditorialErrorState, EditorialLoading } from '../components/ui/States';
import {
  fetchTutorSessions,
  markTutorTopic,
  sendTutorMessage,
} from '../services/vaultAndTutorApi';

const MODES = [
  { id: 'explain', label: 'Explain' },
  { id: 'socratic', label: 'Socratic guide' },
  { id: 'repo', label: 'Repo coach' },
  { id: 'debug', label: 'Debug why' },
];

const DEPTHS = [
  { id: 'simple', label: 'Simple' },
  { id: 'standard', label: 'Standard' },
  { id: 'deep', label: 'Deep' },
];

export function TutorPage() {
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [mode, setMode] = useState('socratic');
  const [depth, setDepth] = useState('standard');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    fetchTutorSessions()
      .then((res) => {
        setSessions(res.sessions || []);
        if (res.sessions?.[0]) {
          setActiveSession(res.sessions[0]);
          setMode(res.sessions[0].mode || 'socratic');
          setDepth(res.sessions[0].depth || 'standard');
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    setSending(true);
    setError('');
    try {
      const res = await sendTutorMessage({
        sessionId: activeSession?._id,
        message: input.trim(),
        mode,
        depth,
      });
      setActiveSession(res.session);
      setSessions((prev) => [
        res.session,
        ...prev.filter((s) => s._id !== res.session._id),
      ]);
      setInput('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleMarkTopic = async (topic, bucket) => {
    if (!activeSession?._id || !topic) return;
    const res = await markTutorTopic({ sessionId: activeSession._id, topic, bucket });
    setActiveSession(res.session);
  };

  const startFresh = () => {
    setActiveSession(null);
    setInput('');
  };

  return (
    <AppShell>
      {loading ? (
        <EditorialLoading label="Preparing your personal tutor…" />
      ) : error && sessions.length === 0 ? (
        <EditorialErrorState message={error} onRetry={load} />
      ) : (
        <div className="pt-10 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Session History & Topic Tracker */}
          <aside className="lg:col-span-3 lg:border-r border-rule lg:pr-6 space-y-8">
            <div>
              <SectionKicker index="AI Tutor" label="Context-Aware" className="mb-4" />
              <Button variant="secondary" size="sm" onClick={startFresh} className="w-full justify-center">
                <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>New conversation</span>
              </Button>
            </div>

            <div>
              <p className="type-kicker text-ink-muted mb-3">Previous sessions</p>
              {sessions.length > 0 ? (
                <ul className="space-y-1.5">
                  {sessions.map((s) => (
                    <li key={s._id}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSession(s);
                          setMode(s.mode || 'explain');
                          setDepth(s.depth || 'standard');
                        }}
                        className={`w-full text-left px-3 py-2 text-[13px] truncate border-l-2 cursor-pointer transition-colors ${
                          activeSession?._id === s._id
                            ? 'border-amber bg-paper-sunken text-ink font-medium'
                            : 'border-transparent text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {s.title}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12.5px] italic font-editorial text-ink-muted">No conversations saved yet.</p>
              )}
            </div>

            {activeSession && (
              <div className="border-t border-rule pt-5 space-y-4">
                <div>
                  <p className="type-kicker text-verdigris mb-1.5">Understood</p>
                  <p className="text-[12.5px] text-ink-secondary">
                    {activeSession.understoodTopics?.join(' · ') || 'None marked yet'}
                  </p>
                </div>
                <div>
                  <p className="type-kicker text-sienna mb-1.5">Needs revision</p>
                  <p className="text-[12.5px] text-ink-secondary">
                    {activeSession.revisionTopics?.join(' · ') || 'None marked yet'}
                  </p>
                </div>
              </div>
            )}
          </aside>

          {/* Right Editorial Conversation Stage */}
          <section className="lg:col-span-9 space-y-7">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
              <SegmentedTabs layoutId="tutor-mode" activeId={mode} onChange={setMode} tabs={MODES} />
              <div className="flex items-center gap-2">
                {DEPTHS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDepth(d.id)}
                    className={`font-index text-[10px] uppercase px-2.5 py-1 border rounded-[2px] cursor-pointer ${
                      depth === d.id ? 'border-ink bg-ink text-paper' : 'border-rule text-ink-muted hover:text-ink'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Messages Thread */}
            <div className="space-y-8 min-h-[320px]">
              {!activeSession?.messages?.length ? (
                <div className="py-12 max-w-[540px]">
                  <h1 className="type-display text-ink mb-4">
                    Think through hard concepts with your real context.
                  </h1>
                  <p className="type-body text-ink-secondary mb-6">
                    Your tutor reads your past assessment mistakes, analyzed GitHub files, connected profiles, and Knowledge Vault notes. Switch to <strong>Socratic guide</strong> to work through problems without spoilers.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      'Walk me through a recurring mistake in my assessments',
                      'Explain how my connected repo handles errors',
                      'Guide me through sliding window intuition step by step',
                    ].map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        onClick={() => setInput(starter)}
                        className="border border-rule px-3.5 py-2 text-[13px] text-ink-secondary hover:border-ink hover:text-ink cursor-pointer"
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeSession.messages.map((msg, i) => (
                  <div
                    key={i}
                    className={
                      msg.role === 'user'
                        ? 'border-l-2 border-ink pl-5 py-1'
                        : 'border border-rule bg-paper-elevated p-6 space-y-4'
                    }
                  >
                    <p className="font-index text-[10px] uppercase text-ink-muted mb-1">
                      {msg.role === 'user' ? 'You' : `SkillBridge Tutor · ${msg.mode} · ${msg.depth}`}
                    </p>
                    <p className={`whitespace-pre-line leading-[1.72] ${msg.role === 'user' ? 'font-editorial text-[20px] text-ink' : 'text-[15px] text-ink'}`}>
                      {msg.content}
                    </p>

                    {msg.exercisePrompt && (
                      <div className="border-l-2 border-amber pl-4 py-1 text-[13.5px] text-ink-secondary">
                        <span className="font-index text-[10px] uppercase text-amber-text block mb-1">Targeted practice</span>
                        {msg.exercisePrompt}
                      </div>
                    )}

                    {msg.citations?.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-rule-subtle">
                        {msg.citations.map((c, ci) => (
                          <span key={ci} className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-ink-muted border border-rule-subtle px-2 py-0.5">
                            <FileCode2 className="h-3 w-3" />
                            {c.label}{c.pageNumber ? ` p.${c.pageNumber}` : ''}
                          </span>
                        ))}
                      </div>
                    )}

                    {msg.role === 'assistant' && msg.resources?.length > 0 && (
                      <div className="border-t border-rule-subtle pt-3.5 space-y-2">
                        <p className="font-index text-[10px] uppercase text-amber-text">
                          Reading Materials &amp; Video Links
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {msg.resources.map((res, ri) => (
                            <a
                              key={ri}
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between gap-2 border border-rule bg-paper px-3 py-2 text-[12.5px] text-ink hover:border-amber transition-colors rounded-[2px]"
                            >
                              <span className="inline-flex items-center gap-2 min-w-0">
                                {res.kind === 'video' ? (
                                  <Video className="h-3.5 w-3.5 text-sienna shrink-0" strokeWidth={1.6} />
                                ) : (
                                  <BookOpen className="h-3.5 w-3.5 text-amber-text shrink-0" strokeWidth={1.6} />
                                )}
                                <span className="truncate">{res.title}</span>
                              </span>
                              <span className="inline-flex items-center gap-1 font-index text-[9.5px] uppercase text-ink-muted shrink-0">
                                {res.kind}
                                <ExternalLink className="h-3 w-3" />
                              </span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {msg.role === 'assistant' && activeSession?._id && (
                      <div className="flex gap-4 pt-1">
                        <button
                          type="button"
                          onClick={() => handleMarkTopic(activeSession.title, 'understood')}
                          className="inline-flex items-center gap-1.5 text-[11.5px] font-index uppercase text-verdigris hover:opacity-80 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Understood</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMarkTopic(activeSession.title, 'revision')}
                          className="inline-flex items-center gap-1.5 text-[11.5px] font-index uppercase text-sienna hover:opacity-80 cursor-pointer"
                        >
                          <Bookmark className="h-3.5 w-3.5" />
                          <span>Needs revision</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {error && <p className="text-[13px] text-sienna">{error}</p>}

            {/* Composer */}
            <form onSubmit={handleSend} className="border-t border-rule pt-5 flex flex-col sm:flex-row gap-3">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(e);
                  }
                }}
                placeholder={`Ask your tutor (${mode} mode, ${depth} depth)…`}
                className="flex-1 resize-none border border-rule bg-paper-elevated px-4 py-3 text-[14.5px] text-ink focus:border-ink focus:outline-none"
              />
              <Button type="submit" variant="primary" size="lg" disabled={sending || !input.trim()}>
                <Send className="h-4 w-4" strokeWidth={1.5} />
                <span>{sending ? 'Thinking…' : 'Send'}</span>
              </Button>
            </form>
          </section>
        </div>
      )}
    </AppShell>
  );
}
