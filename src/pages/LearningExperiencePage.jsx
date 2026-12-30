import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Check, Moon, Sun } from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { ButtonLink } from '../components/ui/Button';
import { SectionKicker } from '../components/ui/Interactive';
import { EditorialLoading } from '../components/ui/States';
import { KnowledgeVaultPanel } from '../components/learning/KnowledgeVaultPanel';
import { EDITORIAL_EASE } from '../components/ui/MotionPrimitives';
import { fetchLearningData, toggleLearningItem } from '../services/appApi';
import { fetchDashboardPayload } from '../services/dashboardApi';

export function LearningExperiencePage() {
  const [modules, setModules] = useState([]);
  const [completedIds, setCompletedIds] = useState([]);
  const [activeModId, setActiveModId] = useState(null);
  const [viewTab, setViewTab] = useState('modules');
  const [lamp, setLamp] = useState(false);
  const [personalPlan, setPersonalPlan] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchLearningData(),
      fetchDashboardPayload().catch(() => null),
    ]).then(([res, dash]) => {
      setModules(res.modules || []);
      setCompletedIds(res.completedItemIds || []);
      if (res.modules?.[0]) setActiveModId(res.modules[0].id);
      if (dash) setPersonalPlan(dash);
      setLoading(false);
    });
  }, []);

  const activeModule = useMemo(
    () => modules.find((m) => m.id === activeModId) || modules[0] || null,
    [modules, activeModId],
  );

  const toggleItem = async (id) => {
    const next = await toggleLearningItem(id, completedIds);
    setCompletedIds(next);
  };

  if (loading || !activeModule) {
    return <EditorialLoading label="Opening focused studio…" />;
  }

  const allTrackableIds = [
    ...activeModule.topics.map((t) => t.id),
    ...activeModule.exercises.map((e) => e.id),
  ];
  const doneCount = allTrackableIds.filter((id) => completedIds.includes(id)).length;
  const fraction = allTrackableIds.length > 0 ? doneCount / allTrackableIds.length : 0;

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        lamp
          ? 'bg-obsidian text-obsidian-ink'
          : 'bg-paper text-ink'
      }`}
    >
      {/* Distraction-Free Top Sanctuary Thread */}
      <header
        className={`sticky top-0 z-30 h-[48px] border-b transition-colors ${
          lamp ? 'bg-obsidian border-obsidian-rule' : 'bg-paper border-rule-subtle'
        }`}
      >
        <div className="mx-auto flex h-full max-w-[1380px] items-center justify-between gap-4 px-5 md:px-10">
          <Link
            to="/dashboard"
            className={`inline-flex items-center gap-2 text-[13px] transition-colors ${
              lamp ? 'text-obsidian-muted hover:text-obsidian-ink' : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <BrandMark className="h-[16px] w-[16px]" accent={lamp ? 'var(--color-amber-glow)' : 'var(--color-amber)'} />
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.4} />
            <span>Back to Dashboard</span>
          </Link>

          <p className={`type-kicker hidden sm:block ${lamp ? 'text-obsidian-muted' : 'text-ink-muted'}`}>
            {viewTab === 'vault' ? 'Personal Knowledge Vault' : `${activeModule.destinationLabel} · ${Math.round(fraction * 100)}% complete`}
          </p>

          <div className="flex items-center gap-2">
            <div className={`inline-flex border text-[11px] font-index uppercase ${lamp ? 'border-obsidian-rule' : 'border-rule'}`}>
              <button
                type="button"
                onClick={() => setViewTab('modules')}
                className={`px-2.5 py-1 cursor-pointer ${viewTab === 'modules' ? (lamp ? 'bg-obsidian-ink text-obsidian' : 'bg-ink text-paper') : ''}`}
              >
                Studio
              </button>
              <button
                type="button"
                onClick={() => setViewTab('vault')}
                className={`px-2.5 py-1 cursor-pointer ${viewTab === 'vault' ? (lamp ? 'bg-obsidian-ink text-obsidian' : 'bg-ink text-paper') : ''}`}
              >
                Vault
              </button>
            </div>
            <ThemeToggle />
            <button
            type="button"
            onClick={() => setLamp((v) => !v)}
            aria-label={lamp ? 'Switch to daylight paper mode' : 'Switch to evening Lamp Mode'}
            className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 text-[12px] cursor-pointer transition-colors ${
              lamp
                ? 'border-obsidian-rule text-obsidian-muted hover:text-obsidian-ink'
                : 'border-rule text-ink-secondary hover:text-ink'
            }`}
          >
            {lamp ? <Sun className="h-3.5 w-3.5" strokeWidth={1.4} /> : <Moon className="h-3.5 w-3.5" strokeWidth={1.4} />}
            <span>{lamp ? 'Paper' : 'Lamp'}</span>
          </button>
          </div>
        </div>

        <motion.div
          className={`absolute bottom-[-1px] left-0 right-0 h-[2px] origin-left ${
            lamp ? 'bg-amber-glow' : 'bg-amber'
          }`}
          animate={{ scaleX: Math.max(0.04, fraction) }}
          transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
          aria-hidden="true"
        />
      </header>

      {personalPlan && (personalPlan.focusTopics?.length > 0 || personalPlan.personalizedResources?.length > 0) && (
        <section
          className={`mx-auto max-w-[1380px] px-5 md:px-10 pt-8`}
        >
          <div
            className={`border p-5 md:p-6 space-y-4 ${
              lamp ? 'border-obsidian-rule bg-obsidian-soft' : 'border-rule border-t-2 border-t-amber bg-paper-elevated'
            }`}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <p className={`type-kicker mb-1 ${lamp ? 'text-amber-glow' : 'text-amber-text'}`}>
                  Personalized From Your Profile, GitHub &amp; Test Results
                </p>
                <h2 className="font-editorial text-[22px]">
                  Study Queue for {personalPlan.profile?.name || 'Your Goals'}
                </h2>
              </div>
              <Link
                to="/assess"
                className={`font-index text-[10.5px] uppercase hover:underline ${lamp ? 'text-verdigris-light' : 'text-verdigris'}`}
              >
                Re-assess after studying →
              </Link>
            </div>
            {personalPlan.focusTopics?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {personalPlan.focusTopics.map((topic) => (
                  <span
                    key={topic}
                    className={`font-index text-[10.5px] uppercase px-2.5 py-1 border ${
                      lamp ? 'border-obsidian-rule text-obsidian-ink' : 'border-amber bg-amber-wash text-amber-text'
                    }`}
                  >
                    {topic}
                  </span>
                ))}
              </div>
            )}
            {personalPlan.personalizedResources?.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {personalPlan.personalizedResources.map((r, i) => (
                  <a
                    key={i}
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center justify-between gap-2 border px-3 py-2 text-[12.5px] transition-colors ${
                      lamp
                        ? 'border-obsidian-rule hover:border-amber-glow text-obsidian-ink'
                        : 'border-rule hover:border-amber text-ink bg-paper'
                    }`}
                  >
                    <span className="truncate">{r.title}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {viewTab === 'vault' ? (
        <div className="mx-auto max-w-[1040px] px-6 md:px-10 py-12 md:py-16">
          <KnowledgeVaultPanel lamp={lamp} />
        </div>
      ) : (
      <div className="mx-auto max-w-[1380px] grid grid-cols-1 lg:grid-cols-[260px_1fr] min-h-[calc(100vh-48px)]">
        {/* Slender Left Module & Progress Outline */}
        <aside
          className={`border-b lg:border-b-0 lg:border-r px-6 py-9 lg:sticky lg:top-[48px] lg:h-[calc(100vh-48px)] lg:overflow-y-auto ${
            lamp ? 'border-obsidian-rule' : 'border-rule-subtle'
          }`}
        >
          <p className={`type-kicker mb-4 ${lamp ? 'text-obsidian-muted' : 'text-ink-muted'}`}>
            Focused Modules
          </p>
          <div className="space-y-2 mb-9">
            {modules.map((mod) => {
              const active = mod.id === activeModule.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setActiveModId(mod.id)}
                  className={`block w-full text-left py-2.5 px-3 border-l-2 transition-colors cursor-pointer ${
                    active
                      ? lamp
                        ? 'border-amber-glow bg-obsidian-soft text-obsidian-ink'
                        : 'border-amber bg-paper-sunken text-ink font-medium'
                      : lamp
                        ? 'border-transparent text-obsidian-muted hover:text-obsidian-ink'
                        : 'border-transparent text-ink-secondary hover:text-ink'
                  }`}
                >
                  <span className="block text-[13.5px] leading-snug">{mod.title}</span>
                  <span className={`font-index text-[10px] uppercase ${lamp ? 'text-obsidian-muted' : 'text-ink-muted'}`}>
                    ~{mod.estimatedMinutes} min
                  </span>
                </button>
              );
            })}
          </div>

          <div className={`border-t pt-6 ${lamp ? 'border-obsidian-rule' : 'border-rule-subtle'}`}>
            <p className={`type-kicker mb-3 ${lamp ? 'text-obsidian-muted' : 'text-ink-muted'}`}>
              Progress
            </p>
            <p className={`font-editorial text-[26px] leading-none mb-2 ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>
              {doneCount} / {allTrackableIds.length}
            </p>
            <p className={`text-[12.5px] ${lamp ? 'text-obsidian-muted' : 'text-ink-secondary'}`}>
              topics & exercises marked complete.
            </p>
          </div>
        </aside>

        {/* Centered 66ch Sanctuary Reading Column */}
        <article className="px-6 md:px-14 py-12 md:py-16">
          <div className="mx-auto max-w-[66ch] space-y-16">
            {/* Header & Learning Objective */}
            <header className={`border-b pb-10 ${lamp ? 'border-obsidian-rule' : 'border-rule'}`}>
              <SectionKicker
                index={activeModule.destinationLabel}
                label={`~${activeModule.estimatedMinutes} min study`}
                inverted={lamp}
                className="mb-5"
              />
              <h1 className={`type-display mb-6 ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>
                {activeModule.title}
              </h1>
              <div className={`border-l-2 pl-5 ${lamp ? 'border-amber-glow' : 'border-amber'}`}>
                <p className={`type-kicker mb-1.5 ${lamp ? 'text-amber-glow' : 'text-amber-text'}`}>
                  Learning Objective
                </p>
                <p className={`font-editorial italic text-[21px] leading-[1.45] ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>
                  {activeModule.objective}
                </p>
              </div>
            </header>

            {/* Topics */}
            <section>
              <h2 className={`type-section mb-6 ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>
                Core Topics
              </h2>
              <div className={`border-t divide-y ${lamp ? 'border-obsidian-rule divide-obsidian-rule' : 'border-rule divide-rule-subtle'}`}>
                {activeModule.topics.map((topic, i) => {
                  const done = completedIds.includes(topic.id);
                  return (
                    <div key={topic.id} className="py-7 flex items-start gap-4">
                      <button
                        type="button"
                        onClick={() => toggleItem(topic.id)}
                        aria-label={done ? `Unmark ${topic.title}` : `Mark ${topic.title} read`}
                        className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                          done
                            ? 'border-verdigris bg-verdigris text-paper-elevated'
                            : lamp
                              ? 'border-obsidian-muted text-transparent hover:border-amber-glow'
                              : 'border-rule text-transparent hover:border-ink'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2} />
                      </button>
                      <div>
                        <p className={`font-index text-[10.5px] uppercase mb-1 ${lamp ? 'text-obsidian-muted' : 'text-ink-muted'}`}>
                          Topic 0{i + 1}
                        </p>
                        <h3 className={`font-editorial text-[23px] mb-2 ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>
                          {topic.title}
                        </h3>
                        <p className={`text-[15.5px] leading-[1.72] mb-3 ${lamp ? 'text-obsidian-muted' : 'text-ink-secondary'}`}>
                          {topic.summary}
                        </p>
                        <p className={`text-[13.5px] italic font-editorial ${lamp ? 'text-amber-glow' : 'text-amber-text'}`}>
                          Field note: {topic.note}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Practical Exercises */}
            <section>
              <h2 className={`type-section mb-6 ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>
                Practical Exercises
              </h2>
              <div className="space-y-4">
                {activeModule.exercises.map((ex) => {
                  const done = completedIds.includes(ex.id);
                  return (
                    <div
                      key={ex.id}
                      className={`border p-5 flex items-start justify-between gap-4 transition-colors ${
                        lamp
                          ? done
                            ? 'border-verdigris-light/60 bg-obsidian-soft'
                            : 'border-obsidian-rule bg-obsidian-soft/50'
                          : done
                            ? 'border-verdigris bg-verdigris-wash/60'
                            : 'border-rule bg-paper-elevated'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <button
                          type="button"
                          onClick={() => toggleItem(ex.id)}
                          aria-label={done ? `Unmark ${ex.title}` : `Complete ${ex.title}`}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border cursor-pointer transition-colors ${
                            done
                              ? 'border-verdigris bg-verdigris text-paper-elevated'
                              : lamp
                                ? 'border-obsidian-muted text-transparent'
                                : 'border-ink-muted text-transparent'
                          }`}
                        >
                          <Check className="h-3 w-3" strokeWidth={2.2} />
                        </button>
                        <div>
                          <p className={`text-[15px] font-medium ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>
                            {ex.title}
                          </p>
                          <p className={`text-[13.5px] leading-relaxed mt-1 ${lamp ? 'text-obsidian-muted' : 'text-ink-secondary'}`}>
                            {ex.detail}
                          </p>
                        </div>
                      </div>
                      <span className={`font-index text-[10.5px] shrink-0 ${lamp ? 'text-obsidian-muted' : 'text-ink-muted'}`}>
                        {ex.minutes}m
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Curated Resources */}
            <section>
              <h2 className={`type-section mb-5 ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>
                Primary Resources
              </h2>
              <ul className={`border-t divide-y ${lamp ? 'border-obsidian-rule divide-obsidian-rule' : 'border-rule divide-rule-subtle'}`}>
                {activeModule.resources.map((res) => (
                  <li key={res.url} className="py-4">
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-baseline justify-between gap-4"
                    >
                      <div>
                        <p className={`text-[15px] font-medium group-hover:underline ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>
                          {res.title}
                        </p>
                        <p className={`text-[13.5px] mt-0.5 ${lamp ? 'text-obsidian-muted' : 'text-ink-secondary'}`}>
                          {res.note}
                        </p>
                      </div>
                      <span className={`inline-flex items-center gap-1 font-index text-[10.5px] shrink-0 ${lamp ? 'text-amber-glow' : 'text-amber-text'}`}>
                        <span>{res.source}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.4} />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            {/* Assessment Criteria */}
            <section className={`border-t pt-10 ${lamp ? 'border-obsidian-rule' : 'border-rule'}`}>
              <h2 className={`type-section mb-4 ${lamp ? 'text-obsidian-ink' : 'text-ink'}`}>
                Assessment Criteria
              </h2>
              <ul className="space-y-2.5 mb-8">
                {activeModule.criteria.map((c) => (
                  <li
                    key={c}
                    className={`flex items-start gap-3 text-[14.5px] leading-relaxed ${
                      lamp ? 'text-obsidian-muted' : 'text-ink-secondary'
                    }`}
                  >
                    <span className={`mt-2 h-1.5 w-1.5 rounded-full shrink-0 ${lamp ? 'bg-amber-glow' : 'bg-amber'}`} />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>

              <ButtonLink to="/assess" variant={lamp ? 'inverted' : 'primary'} size="lg">
                <span>Test understanding in Assessments</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} />
              </ButtonLink>
            </section>
          </div>
        </article>
      </div>
      )}
    </div>
  );
}
