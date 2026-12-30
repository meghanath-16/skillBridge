import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Plus, X, Cloud, AlertCircle } from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import { Button } from '../components/ui/Button';
import { EditorialInput, EditorialTextarea } from '../components/ui/Input';
import { SegmentedTabs, SectionKicker } from '../components/ui/Interactive';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { EDITORIAL_EASE, SETTLE_EASE } from '../components/ui/MotionPrimitives';
import { ChoiceCard } from '../components/onboarding/ChoiceCard';
import { StepIllustration } from '../components/onboarding/StepIllustrations';
import { JourneyTransition } from '../components/onboarding/JourneyTransition';
import {
  GOAL_OPTIONS,
  INITIAL_DRAFT,
  LEARNING_STYLE_OPTIONS,
  PROFICIENCY_LEVELS,
  RHYTHM_OPTIONS,
  ROLE_SUGGESTIONS,
  STAGE_OPTIONS,
  SUGGESTED_SKILLS,
} from '../data/onboardingOptions';
import {
  buildLocalPreviewProfile,
  validateStep,
} from '../utils/onboardingValidation';
import {
  checkApiHealth,
  clearLocalDraft,
  fetchServerDraft,
  getOrCreateClientId,
  loadLocalDraft,
  saveCompletedLocalProfile,
  saveLocalDraft,
  submitOnboardingToApi,
  syncServerDraft,
} from '../services/onboardingApi';

const TOTAL_STEPS = 6;
const STEP_LABELS = ['Aspiration', 'Stage', 'Skills', 'Future', 'Cadence', 'Style'];

export function OnboardingPage() {
  const navigate = useNavigate();
  const clientId = useMemo(() => getOrCreateClientId(), []);

  const [draft, setDraft] = useState(() => {
    const saved = loadLocalDraft();
    return saved ? { ...INITIAL_DRAFT, ...saved } : INITIAL_DRAFT;
  });
  const [step, setStep] = useState(() => {
    const saved = loadLocalDraft();
    return saved?.currentStep >= 1 && saved.currentStep <= TOTAL_STEPS
      ? saved.currentStep
      : 1;
  });
  const [direction, setDirection] = useState(1);
  const [errors, setErrors] = useState({});
  const [skillInput, setSkillInput] = useState('');
  const [roleInput, setRoleInput] = useState('');
  const [apiState, setApiState] = useState('checking'); // 'checking' | 'online' | 'offline'
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [transitionProfile, setTransitionProfile] = useState(null);
  const syncTimerRef = useRef(null);

  // Check Express/MongoDB status and hydrate server draft once if local draft is empty
  useEffect(() => {
    let active = true;
    (async () => {
      const health = await checkApiHealth();
      if (!active) return;
      const connected = Boolean(health.ok && health.mongoState === 'connected');
      setApiState(connected ? 'online' : 'offline');

      if (connected && !loadLocalDraft()) {
        const remote = await fetchServerDraft(clientId);
        if (active && remote && remote.status === 'draft') {
          setDraft((prev) => ({
            ...prev,
            ...remote,
            studentInfo: { ...prev.studentInfo, ...(remote.studentInfo || {}) },
            professionalInfo: { ...prev.professionalInfo, ...(remote.professionalInfo || {}) },
            idealFuture: { ...prev.idealFuture, ...(remote.idealFuture || {}) },
            timeAvailability: { ...prev.timeAvailability, ...(remote.timeAvailability || {}) },
          }));
          if (remote.currentStep) setStep(remote.currentStep);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [clientId]);

  // Persist draft immediately to localStorage + debounced sync to Express/MongoDB
  useEffect(() => {
    const snapshot = { ...draft, currentStep: step };
    saveLocalDraft(snapshot);

    if (apiState === 'online') {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(() => {
        syncServerDraft(clientId, snapshot);
      }, 450);
    }
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [draft, step, apiState, clientId]);

  const update = (patch) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setErrors({});
    setSubmitError(null);
  };

  const addSkill = (rawName) => {
    const name = rawName.trim();
    if (!name) return;
    if (draft.skills.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
      setSkillInput('');
      return;
    }
    update({
      skills: [...draft.skills, { name, proficiency: 'working' }],
    });
    setSkillInput('');
  };

  const updateSkillLevel = (name, proficiency) => {
    update({
      skills: draft.skills.map((s) =>
        s.name === name ? { ...s, proficiency } : s,
      ),
    });
  };

  const removeSkill = (name) => {
    update({
      skills: draft.skills.filter((s) => s.name !== name),
    });
  };

  const toggleRole = (role) => {
    const exists = draft.idealFuture.targetRoles.includes(role);
    const nextRoles = exists
      ? draft.idealFuture.targetRoles.filter((r) => r !== role)
      : [...draft.idealFuture.targetRoles, role].slice(0, 3);
    update({
      idealFuture: { ...draft.idealFuture, targetRoles: nextRoles },
    });
  };

  const addCustomRole = () => {
    const cleaned = roleInput.trim();
    if (!cleaned) return;
    if (!draft.idealFuture.targetRoles.includes(cleaned)) {
      update({
        idealFuture: {
          ...draft.idealFuture,
          targetRoles: [...draft.idealFuture.targetRoles, cleaned].slice(0, 3),
        },
      });
    }
    setRoleInput('');
  };

  const goToNext = () => {
    const stepErrors = validateStep(step, draft);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setDirection(1);
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goToBack = () => {
    setErrors({});
    setDirection(-1);
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToStep = (target) => {
    if (target <= step) {
      setErrors({});
      setDirection(target < step ? -1 : 1);
      setStep(target);
    }
  };

  const handleSubmit = async () => {
    const stepErrors = validateStep(6, draft);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }

    // Validate all steps before hitting backend
    for (let s = 1; s <= TOTAL_STEPS; s += 1) {
      const check = validateStep(s, draft);
      if (Object.keys(check).length > 0) {
        setErrors(check);
        setDirection(-1);
        setStep(s);
        return;
      }
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const result = await submitOnboardingToApi(clientId, draft);
      const record = {
        ...result.profile,
        startingProfile: result.startingProfile,
        persistedIn: 'mongodb',
      };
      saveCompletedLocalProfile(record);
      clearLocalDraft();
      setTransitionProfile(record);
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length > 0) {
        setErrors(err.fields);
        setSubmitError(err.message);
      } else {
        setSubmitError(
          err.message ||
            'Could not reach the SkillBridge server. Start the server or continue locally to preview your dashboard.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleContinueLocally = () => {
    const record = {
      ...draft,
      clientId,
      status: 'completed',
      startingProfile: buildLocalPreviewProfile(draft),
      persistedIn: 'local_preview',
      completedAt: new Date().toISOString(),
    };
    saveCompletedLocalProfile(record);
    clearLocalDraft();
    setTransitionProfile(record);
  };

  const approxWeeklyLabel = useMemo(() => {
    const { mode, amount, rhythm } = draft.timeAvailability;
    if (mode === 'daily') {
      const wk = ((amount * 6) / 60).toFixed(1);
      return `${amount} min / day (~${wk} hrs / week) · ${rhythm} rhythm`;
    }
    const day = Math.round((amount * 60) / 6);
    return `${amount} hrs / week (~${day} min on most days) · ${rhythm} rhythm`;
  }, [draft.timeAvailability]);

  if (transitionProfile) {
    return (
      <JourneyTransition
        profileRecord={transitionProfile}
        onStartAssessments={() => navigate('/assess')}
        onEnterDashboard={() => navigate('/dashboard')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      {/* Chrome-Stripped Sanctuary Top Bar */}
      <header className="sticky top-0 z-30 h-[59px] bg-paper border-b border-rule-subtle">
        <div className="h-[3px] w-full bg-academic-ribbon" aria-hidden="true" />
        <div className="mx-auto flex h-[56px] max-w-[1320px] items-center justify-between gap-4 px-5 md:px-10">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[13px] text-ink-secondary hover:text-ink transition-colors"
          >
            <BrandMark className="h-[17px] w-[17px]" />
            <span className="font-editorial text-[17px] text-ink hidden sm:inline">SkillBridge</span>
            <span className="text-rule hidden sm:inline">/</span>
            <span className="inline-flex items-center gap-1 text-[12.5px]">
              <ArrowLeft className="h-3 w-3" strokeWidth={1.4} />
              <span>Exit</span>
            </span>
          </Link>

          {/* Minimalist Stepper Dots */}
          <nav aria-label="Onboarding steps" className="flex items-center gap-2 sm:gap-3">
            {STEP_LABELS.map((label, i) => {
              const idx = i + 1;
              const isCurrent = idx === step;
              const isPast = idx < step;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => jumpToStep(idx)}
                  disabled={idx > step}
                  aria-label={`Step ${idx}: ${label}`}
                  className="flex items-center gap-1.5 disabled:cursor-default cursor-pointer group"
                >
                  <span
                    className={`h-2 w-2 rounded-full transition-colors ${
                      isCurrent
                        ? 'bg-amber ring-4 ring-amber-wash'
                        : isPast
                          ? 'bg-verdigris'
                          : 'border border-rule bg-transparent'
                    }`}
                  />
                  <span
                    className={`hidden md:inline font-index text-[10px] uppercase transition-colors ${
                      isCurrent ? 'text-ink font-medium' : isPast ? 'text-verdigris' : 'text-ink-muted/60'
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Quiet Persistence Status + Theme Toggle */}
          <div className="flex items-center gap-3 text-[11px] font-index uppercase text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Cloud className="h-3.5 w-3.5" strokeWidth={1.4} />
              <span className="hidden sm:inline">
                {apiState === 'online' ? 'Saved online' : 'Draft saved locally'}
              </span>
            </span>
            <ThemeToggle />
          </div>
        </div>

        {/* 2px Animated Burnished Amber Progress Thread */}
        <motion.div
          className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-amber origin-left"
          animate={{ scaleX: step / TOTAL_STEPS }}
          transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
          aria-hidden="true"
        />
      </header>

      {/* Main Conversational Split */}
      <main className="flex-1 mx-auto w-full max-w-[1220px] px-5 md:px-10 py-10 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Conversational Stage */}
          <div className="lg:col-span-8 max-w-[680px]">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={step}
                custom={direction}
                initial={{ opacity: 0, x: direction > 0 ? 22 : -22 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction > 0 ? -18 : 18 }}
                transition={{ duration: 0.34, ease: EDITORIAL_EASE }}
              >
                {/* STEP 1 */}
                {step === 1 && (
                  <div>
                    <SectionKicker index="01 / 06" label="Opening conversation" className="mb-5" />
                    <h1 className="type-display text-ink mb-4">
                      What are you working towards?
                    </h1>
                    <p className="type-body text-ink-secondary mb-8 max-w-[54ch]">
                      Pick the direction that feels most honest right now — your path adjusts anytime your curiosity evolves.
                    </p>

                    {/* Profile Type Switcher (Student / Working Professional) */}
                    <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-y border-rule-subtle py-4">
                      <span className="type-kicker text-ink-muted">I am joining as a</span>
                      <SegmentedTabs
                        layoutId="onboard-profile-type"
                        activeId={draft.profileType}
                        onChange={(v) => update({ profileType: v })}
                        tabs={[
                          { id: 'student', label: 'Student' },
                          { id: 'professional', label: 'Working professional' },
                        ]}
                      />
                    </div>

                    <div className="space-y-3 mb-8">
                      {GOAL_OPTIONS.map((opt, idx) => (
                        <ChoiceCard
                          key={opt.value}
                          index={`0${idx + 1}`}
                          title={opt.value}
                          subtitle={opt.subtitle}
                          tag={opt.tag}
                          selected={draft.goal === opt.value}
                          onClick={() => update({ goal: opt.value })}
                        />
                      ))}
                    </div>

                    {errors.goal && (
                      <p className="text-[13.5px] text-sienna mb-6 flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                        <span>{errors.goal}</span>
                      </p>
                    )}

                    {/* Minimal optional personal fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-rule-subtle">
                      <EditorialInput
                        label="First name (optional)"
                        placeholder="How should we greet you?"
                        value={draft.name}
                        onChange={(e) => update({ name: e.target.value })}
                      />
                      <EditorialInput
                        label="Email (optional)"
                        type="email"
                        placeholder="To retrieve your atlas later"
                        value={draft.email}
                        error={errors.email}
                        onChange={(e) => update({ email: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {/* STEP 2 */}
                {step === 2 && (
                  <div>
                    <SectionKicker index="02 / 06" label="Starting elevation" className="mb-5" />
                    <h1 className="type-display text-ink mb-4">
                      Where are you currently in your journey?
                    </h1>
                    <p className="type-body text-ink-secondary mb-8 max-w-[54ch]">
                      No right or wrong answer — naming your real starting point saves months of repeating what you already know.
                    </p>

                    <div className="space-y-3 mb-6">
                      {STAGE_OPTIONS.map((opt, idx) => (
                        <ChoiceCard
                          key={opt.value}
                          index={`0${idx + 1}`}
                          title={opt.value}
                          subtitle={opt.subtitle}
                          selected={draft.journeyStage === opt.value}
                          onClick={() => update({ journeyStage: opt.value })}
                        />
                      ))}
                    </div>

                    {errors.journeyStage && (
                      <p className="text-[13.5px] text-sienna flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                        <span>{errors.journeyStage}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* STEP 3 */}
                {step === 3 && (
                  <div>
                    <SectionKicker index="03 / 06" label="Current capabilities" className="mb-5" />
                    <h1 className="type-display text-ink mb-4">
                      What skills do you currently have?
                    </h1>
                    <p className="type-body text-ink-secondary mb-8 max-w-[54ch]">
                      Add technologies, languages, or concepts you’ve touched — and set an honest proficiency level for each.
                    </p>

                    {/* Add Custom Technology */}
                    <div className="flex flex-col sm:flex-row sm:items-end gap-4 mb-7">
                      <EditorialInput
                        label="Add a technology or skill"
                        placeholder="e.g., React, Python, SQL, PyTorch…"
                        value={skillInput}
                        onChange={(e) => setSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addSkill(skillInput);
                          }
                        }}
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => addSkill(skillInput)}
                        className="shrink-0"
                      >
                        <Plus className="h-4 w-4" strokeWidth={1.5} />
                        <span>Add</span>
                      </Button>
                    </div>

                    {/* Quick Pick Suggestions */}
                    <div className="mb-9">
                      <p className="type-kicker text-ink-muted mb-3">Quick add</p>
                      <div className="flex flex-wrap gap-2">
                        {SUGGESTED_SKILLS.map((tech) => {
                          const added = draft.skills.some(
                            (s) => s.name.toLowerCase() === tech.toLowerCase(),
                          );
                          return (
                            <button
                              key={tech}
                              type="button"
                              onClick={() => (added ? removeSkill(tech) : addSkill(tech))}
                              aria-pressed={added}
                              className={`px-3 py-1.5 text-[13px] border rounded-[2px] transition-colors cursor-pointer ${
                                added
                                  ? 'border-ink bg-ink text-paper'
                                  : 'border-rule text-ink-secondary hover:border-ink hover:text-ink'
                              }`}
                            >
                              {added ? `✓ ${tech}` : `+ ${tech}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Added Skills & Proficiency Ledger */}
                    {draft.skills.length > 0 && (
                      <div className="border-t border-rule mb-6">
                        <div className="flex items-center justify-between py-2.5 border-b border-rule-subtle">
                          <span className="type-kicker text-ink-muted">Your skills ({draft.skills.length})</span>
                          <span className="type-kicker text-ink-muted hidden sm:inline">Proficiency level</span>
                        </div>
                        {draft.skills.map((skill) => (
                          <div
                            key={skill.name}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 border-b border-rule-subtle"
                          >
                            <div className="flex items-center justify-between sm:justify-start gap-3">
                              <span className="font-medium text-[15px] text-ink">{skill.name}</span>
                              <button
                                type="button"
                                onClick={() => removeSkill(skill.name)}
                                aria-label={`Remove ${skill.name}`}
                                className="sm:hidden text-ink-muted hover:text-sienna cursor-pointer"
                              >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5 flex-wrap">
                              {PROFICIENCY_LEVELS.map((lvl) => {
                                const active = skill.proficiency === lvl.value;
                                return (
                                  <button
                                    key={lvl.value}
                                    type="button"
                                    onClick={() => updateSkillLevel(skill.name, lvl.value)}
                                    aria-pressed={active}
                                    className={`px-2.5 py-1 text-[11px] font-index uppercase rounded-[2px] border transition-colors cursor-pointer ${
                                      active
                                        ? 'border-amber bg-amber-wash text-amber-text font-medium'
                                        : 'border-rule-subtle text-ink-muted hover:border-rule hover:text-ink'
                                    }`}
                                  >
                                    {lvl.label}
                                  </button>
                                );
                              })}
                              <button
                                type="button"
                                onClick={() => removeSkill(skill.name)}
                                aria-label={`Remove ${skill.name}`}
                                className="hidden sm:inline-flex ml-2 h-7 w-7 items-center justify-center text-ink-muted hover:text-sienna transition-colors cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {errors.skills && (
                      <p className="text-[13.5px] text-sienna flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                        <span>{errors.skills}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* STEP 4 */}
                {step === 4 && (
                  <div>
                    <SectionKicker index="04 / 06" label="Target horizon" className="mb-5" />
                    <h1 className="type-display text-ink mb-4">
                      What does your ideal future look like?
                    </h1>
                    <p className="type-body text-ink-secondary mb-8 max-w-[54ch]">
                      Pick up to three target roles and share a quiet line about the kind of work or impact you hope to step into.
                    </p>

                    <div className="mb-7">
                      <p className="type-kicker text-ink-muted mb-3">
                        Target roles ({draft.idealFuture.targetRoles.length} / 3)
                      </p>
                      <div className="flex flex-wrap gap-2.5 mb-5">
                        {ROLE_SUGGESTIONS[draft.profileType].map((role) => {
                          const active = draft.idealFuture.targetRoles.includes(role);
                          return (
                            <button
                              key={role}
                              type="button"
                              onClick={() => toggleRole(role)}
                              aria-pressed={active}
                              className={`px-3.5 py-2 text-[13.5px] border rounded-[2px] transition-colors cursor-pointer ${
                                active
                                  ? 'border-ink bg-ink text-paper'
                                  : 'border-rule text-ink-secondary hover:border-ink hover:text-ink'
                              }`}
                            >
                              {active ? `✓ ${role}` : role}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex items-end gap-3 max-w-[380px]">
                        <EditorialInput
                          placeholder="Add another target role…"
                          value={roleInput}
                          onChange={(e) => setRoleInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addCustomRole();
                            }
                          }}
                        />
                        <Button type="button" variant="ghost" size="sm" onClick={addCustomRole}>
                          Add
                        </Button>
                      </div>
                    </div>

                    <EditorialTextarea
                      label="Career goals & what excites you"
                      rows={3}
                      placeholder="e.g., I want to build reliable backend systems on a thoughtful product team, or ship applied AI tools that solve everyday problems…"
                      value={draft.idealFuture.careerGoals}
                      onChange={(e) =>
                        update({
                          idealFuture: {
                            ...draft.idealFuture,
                            careerGoals: e.target.value,
                          },
                        })
                      }
                      className="mb-8"
                    />

                    {/* Tailored Student vs Professional Context Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-rule-subtle">
                      {draft.profileType === 'student' ? (
                        <>
                          <EditorialInput
                            label="Degree / track (optional)"
                            placeholder="e.g., B.Tech Computer Science"
                            value={draft.studentInfo.degree}
                            onChange={(e) =>
                              update({
                                studentInfo: { ...draft.studentInfo, degree: e.target.value },
                              })
                            }
                          />
                          <EditorialInput
                            label="Expected graduation (optional)"
                            placeholder="e.g., 2027"
                            value={draft.studentInfo.graduationYear}
                            onChange={(e) =>
                              update({
                                studentInfo: {
                                  ...draft.studentInfo,
                                  graduationYear: e.target.value,
                                },
                              })
                            }
                          />
                        </>
                      ) : (
                        <>
                          <EditorialInput
                            label="Current role (optional)"
                            placeholder="e.g., Operations Analyst, QA Engineer"
                            value={draft.professionalInfo.currentRole}
                            onChange={(e) =>
                              update({
                                professionalInfo: {
                                  ...draft.professionalInfo,
                                  currentRole: e.target.value,
                                },
                              })
                            }
                          />
                          <EditorialInput
                            label="Years of experience (optional)"
                            placeholder="e.g., 3 years"
                            value={draft.professionalInfo.yearsExperience}
                            onChange={(e) =>
                              update({
                                professionalInfo: {
                                  ...draft.professionalInfo,
                                  yearsExperience: e.target.value,
                                },
                              })
                            }
                          />
                        </>
                      )}
                    </div>

                    {errors.idealFuture && (
                      <p className="mt-5 text-[13.5px] text-sienna flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                        <span>{errors.idealFuture}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* STEP 5 */}
                {step === 5 && (
                  <div>
                    <SectionKicker index="05 / 06" label="Sustainable rhythm" className="mb-5" />
                    <h1 className="type-display text-ink mb-4">
                      How much time can you dedicate?
                    </h1>
                    <p className="type-body text-ink-secondary mb-8 max-w-[54ch]">
                      Steady weeks outlast ambitious plans abandoned by Thursday. Choose what fits your real life.
                    </p>

                    <div className="mb-8">
                      <SegmentedTabs
                        layoutId="time-mode"
                        activeId={draft.timeAvailability.mode}
                        onChange={(mode) =>
                          update({
                            timeAvailability: {
                              ...draft.timeAvailability,
                              mode,
                              unit: mode === 'daily' ? 'minutes' : 'hours',
                              amount: mode === 'daily' ? 45 : 6,
                            },
                          })
                        }
                        tabs={[
                          { id: 'weekly', label: 'Weekly availability' },
                          { id: 'daily', label: 'Daily availability' },
                        ]}
                      />
                    </div>

                    <div className="border border-rule bg-paper-elevated p-7 mb-8">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
                        <span className="type-kicker text-ink-muted">Protected focus</span>
                        <span className="font-editorial text-[34px] text-ink tabular-nums">
                          {draft.timeAvailability.amount}{' '}
                          <span className="text-[18px] text-ink-secondary">
                            {draft.timeAvailability.mode === 'daily' ? 'min / day' : 'hrs / week'}
                          </span>
                        </span>
                      </div>

                      <input
                        type="range"
                        aria-label="Time availability slider"
                        min={draft.timeAvailability.mode === 'daily' ? 15 : 2}
                        max={draft.timeAvailability.mode === 'daily' ? 240 : 25}
                        step={draft.timeAvailability.mode === 'daily' ? 15 : 1}
                        value={draft.timeAvailability.amount}
                        onChange={(e) =>
                          update({
                            timeAvailability: {
                              ...draft.timeAvailability,
                              amount: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full accent-[var(--color-amber)] cursor-pointer"
                      />

                      <p className="mt-5 text-[14px] text-ink-secondary border-t border-rule-subtle pt-4">
                        {approxWeeklyLabel}
                      </p>
                    </div>

                    <div>
                      <p className="type-kicker text-ink-muted mb-3">When do you focus best?</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {RHYTHM_OPTIONS.map((opt) => {
                          const active = draft.timeAvailability.rhythm === opt.value;
                          return (
                            <motion.button
                              key={opt.value}
                              type="button"
                              whileTap={{ scale: 0.98 }}
                              transition={{ duration: 0.12, ease: SETTLE_EASE }}
                              onClick={() =>
                                update({
                                  timeAvailability: {
                                    ...draft.timeAvailability,
                                    rhythm: opt.value,
                                  },
                                })
                              }
                              aria-pressed={active}
                              className={`py-3 text-[13px] font-index uppercase border rounded-[2px] cursor-pointer transition-colors ${
                                active
                                  ? 'border-ink bg-ink text-paper'
                                  : 'border-rule text-ink-secondary hover:border-ink hover:text-ink'
                              }`}
                            >
                              {opt.label}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    {errors.timeAvailability && (
                      <p className="mt-5 text-[13.5px] text-sienna flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                        <span>{errors.timeAvailability}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* STEP 6 */}
                {step === 6 && (
                  <div>
                    <SectionKicker index="06 / 06" label="How you learn best" className="mb-5" />
                    <h1 className="type-display text-ink mb-4">
                      What is your preferred learning style?
                    </h1>
                    <p className="type-body text-ink-secondary mb-8 max-w-[54ch]">
                      Last question. We’ll shape your starting sequence around the format that actually keeps you curious and returning.
                    </p>

                    <div className="space-y-3 mb-6">
                      {LEARNING_STYLE_OPTIONS.map((opt, idx) => (
                        <ChoiceCard
                          key={opt.value}
                          index={`0${idx + 1}`}
                          title={opt.value}
                          subtitle={opt.subtitle}
                          tag={opt.tag}
                          selected={draft.learningStyle === opt.value}
                          onClick={() => update({ learningStyle: opt.value })}
                        />
                      ))}
                    </div>

                    {errors.learningStyle && (
                      <p className="text-[13.5px] text-sienna flex items-center gap-2 mb-4">
                        <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                        <span>{errors.learningStyle}</span>
                      </p>
                    )}

                    {/* Honest Persistence Banner if Backend/MongoDB is Offline */}
                    {submitError && (
                      <div className="mt-6 border border-sienna bg-sienna-wash p-5 space-y-3">
                        <p className="type-kicker text-sienna flex items-center gap-2">
                          <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
                          <span>Could not save online</span>
                        </p>
                        <p className="text-[14px] leading-relaxed text-ink">
                          {submitError}
                        </p>
                        <div className="flex flex-wrap items-center gap-4 pt-1">
                          <button
                            type="button"
                            onClick={handleContinueLocally}
                            className="link-ink text-[13.5px] font-medium text-ink"
                          >
                            Continue locally to preview dashboard →
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Footer Controls */}
            <div className="mt-10 pt-6 border-t border-rule flex flex-wrap items-center justify-between gap-4">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={goToBack}
                  className="inline-flex items-center gap-2 text-[14px] text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.4} />
                  <span>Previous</span>
                </button>
              ) : (
                <span className="font-index text-[11px] uppercase text-ink-muted">
                  Progress saves automatically
                </span>
              )}

              {step < TOTAL_STEPS ? (
                <Button variant="primary" size="lg" onClick={goToNext}>
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              ) : (
                <Button
                  variant="amber"
                  size="lg"
                  disabled={submitting}
                  onClick={handleSubmit}
                >
                  <span>{submitting ? 'Building your atlas…' : 'Create my starting profile'}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              )}
            </div>
          </div>

          {/* Right Live Editorial Illustration & Snapshot */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
            <StepIllustration step={step} draft={draft} />

            <div className="border-t border-rule pt-5 space-y-3 text-[13.5px]">
              <p className="type-kicker text-ink-muted mb-3">Captured so far</p>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted shrink-0">Goal</span>
                <span className="text-ink text-right truncate">
                  {draft.goal || '—'}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted shrink-0">Stage</span>
                <span className="text-ink text-right truncate">
                  {draft.journeyStage || '—'}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted shrink-0">Skills</span>
                <span className="font-index text-ink">
                  {draft.skills.length > 0 ? `${draft.skills.length} added` : '—'}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted shrink-0">Cadence</span>
                <span className="font-index text-ink">
                  {draft.timeAvailability.mode === 'daily'
                    ? `${draft.timeAvailability.amount}m / day`
                    : `${draft.timeAvailability.amount}h / wk`}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted shrink-0">Style</span>
                <span className="text-ink text-right truncate">
                  {draft.learningStyle || '—'}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
