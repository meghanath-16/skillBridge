import { useEffect, useState } from 'react';
import { AppShell } from '../components/layout/AppShell';
import { EditorialEmptyState, EditorialErrorState, EditorialLoading } from '../components/ui/States';
import { EvaluationOverview } from '../components/assessments/EvaluationOverview';
import { KnowledgeWorkspace } from '../components/assessments/KnowledgeWorkspace';
import { AlgorithmWorkspace } from '../components/assessments/AlgorithmWorkspace';
import { DevelopmentWorkspace } from '../components/assessments/DevelopmentWorkspace';
import { DebriefPanel } from '../components/assessments/DebriefPanel';
import { ProjectEvaluationStudio } from '../components/assessments/ProjectEvaluationStudio';
import { SystemDesignStudio } from '../components/assessments/SystemDesignStudio';
import { SegmentedTabs } from '../components/ui/Interactive';
import {
  connectGitHubSource,
  connectLeetCodeSource,
  deleteLearningMaterial,
  fetchEvaluationOverview,
  generateBigMasteryTest,
  generateEvaluationSession,
  runSandboxTests,
  submitEvaluationSession,
  uploadLearningMaterial,
} from '../services/evaluationApi';

export function AssessmentsPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [activeSession, setActiveSession] = useState(null);
  const [codeDraft, setCodeDraft] = useState('');
  const [runOutput, setRunOutput] = useState(null);
  const [activeDebrief, setActiveDebrief] = useState(null);
  const [studioMode, setStudioMode] = useState('hub'); // 'hub' | 'projects' | 'system_design'

  const loadOverview = () => {
    setLoading(true);
    setError('');
    fetchEvaluationOverview()
      .then((res) => setOverview(res))
      .catch((err) => {
        if (err.status === 404) {
          setOverview(null);
        } else {
          setError(err.message || 'Unable to connect to the evaluation backend.');
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleConnectGitHub = async (username) => {
    setBusyAction('github');
    try {
      const res = await connectGitHubSource(username);
      setOverview((prev) => ({
        ...prev,
        github: res.github,
        evidenceSkills: res.evidenceSkills,
      }));
    } finally {
      setBusyAction('');
    }
  };

  const handleConnectLeetCode = async (username) => {
    setBusyAction('leetcode');
    try {
      const res = await connectLeetCodeSource(username);
      setOverview((prev) => ({ ...prev, leetcode: res.leetcode }));
      // Refresh adaptive recommendation after LeetCode sync
      const fresh = await fetchEvaluationOverview().catch(() => null);
      if (fresh) setOverview(fresh);
    } finally {
      setBusyAction('');
    }
  };

  const handleUploadMaterial = async (payload) => {
    setBusyAction('material');
    try {
      const res = await uploadLearningMaterial(payload);
      setOverview((prev) => ({
        ...prev,
        learningMaterials: res.learningMaterials,
        evidenceSkills: res.evidenceSkills,
      }));
    } finally {
      setBusyAction('');
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    const res = await deleteLearningMaterial(materialId);
    setOverview((prev) => ({ ...prev, learningMaterials: res.learningMaterials }));
  };

  const handleStartTrack = async (track) => {
    setBusyAction(`gen_${track}`);
    setError('');
    setRunOutput(null);
    setActiveDebrief(null);
    try {
      const session = await generateEvaluationSession({ track });
      setActiveSession(session);
      if (track === 'algorithm') {
        setCodeDraft(session.payload.problem.starterCode || '');
      } else if (track === 'development') {
        setCodeDraft(session.payload.task.starterCode || '');
      } else {
        setCodeDraft('');
      }
    } catch (err) {
      setError(err.message || 'Unable to generate session.');
    } finally {
      setBusyAction('');
    }
  };

  const handleStartBigTest = async (topics) => {
    setBusyAction('gen_big');
    setError('');
    setRunOutput(null);
    setActiveDebrief(null);
    try {
      const session = await generateBigMasteryTest({ topics });
      setActiveSession(session);
      setCodeDraft('');
    } catch (err) {
      setError(err.message || 'Unable to generate Big Mastery Test.');
    } finally {
      setBusyAction('');
    }
  };

  const handleRunTests = async () => {
    if (!activeSession) return;
    setBusyAction('run');
    try {
      const res = await runSandboxTests({
        sessionId: activeSession.sessionId,
        code: codeDraft,
      });
      setRunOutput(res);
    } catch (err) {
      setRunOutput({ fatalError: err.message, results: [] });
    } finally {
      setBusyAction('');
    }
  };

  const handleSubmit = async (answers) => {
    if (!activeSession) return;
    setBusyAction('submit');
    try {
      const res = await submitEvaluationSession({
        sessionId: activeSession.sessionId,
        answers,
        code: codeDraft,
      });
      setActiveDebrief(res.attempt);
      setActiveSession(null);
      setRunOutput(null);
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              competencyProfile: res.competencyProfile || prev.competencyProfile,
              evidenceSkills: res.evidenceSkills?.length ? res.evidenceSkills : prev.evidenceSkills,
              attempts: [res.attempt, ...(prev.attempts || [])],
            }
          : prev,
      );
    } catch (err) {
      setError(err.message || 'Failed to submit evaluation.');
    } finally {
      setBusyAction('');
    }
  };

  const isFullBleed =
    activeSession?.track === 'algorithm' || activeSession?.track === 'development';

  return (
    <AppShell
      fullBleed={isFullBleed}
      persistedIn={overview?.persistedIn}
      userName={overview?.userName || ''}
    >
      {loading ? (
        <EditorialLoading label="Loading evidence-based evaluation system…" />
      ) : error && !overview ? (
        <EditorialErrorState message={error} onRetry={loadOverview} />
      ) : !overview ? (
        <EditorialEmptyState
          kicker="Evaluation System"
          title="Complete onboarding first to unlock evaluations."
          body="SkillBridge grounds every assessment in your real onboarding profile, connected GitHub repositories, LeetCode stats, and uploaded materials — never static mock quizzes."
          ctaLabel="Begin onboarding"
          ctaTo="/onboarding"
        />
      ) : activeDebrief ? (
        <DebriefPanel
          attempt={activeDebrief}
          busyBigTest={busyAction === 'gen_big'}
          onStartBigTest={handleStartBigTest}
          onBack={() => {
            setActiveDebrief(null);
            loadOverview();
          }}
        />
      ) : activeSession?.track === 'knowledge' ? (
        <KnowledgeWorkspace
          session={activeSession}
          submitting={busyAction === 'submit'}
          onExit={() => setActiveSession(null)}
          onSubmit={handleSubmit}
        />
      ) : activeSession?.track === 'algorithm' ? (
        <AlgorithmWorkspace
          session={activeSession}
          code={codeDraft}
          onCodeChange={setCodeDraft}
          running={busyAction === 'run'}
          submitting={busyAction === 'submit'}
          runOutput={runOutput}
          onRunTests={handleRunTests}
          onSubmit={() => handleSubmit({})}
          onExit={() => setActiveSession(null)}
        />
      ) : activeSession?.track === 'development' ? (
        <DevelopmentWorkspace
          session={activeSession}
          code={codeDraft}
          onCodeChange={setCodeDraft}
          running={busyAction === 'run'}
          submitting={busyAction === 'submit'}
          runOutput={runOutput}
          onRunTests={handleRunTests}
          onSubmit={() => handleSubmit({})}
          onExit={() => setActiveSession(null)}
        />
      ) : (
        <>
          <div className="pt-8 border-b border-rule-subtle">
            <SegmentedTabs
              layoutId="assess-studio-mode"
              activeId={studioMode}
              onChange={setStudioMode}
              tabs={[
                { id: 'hub', label: 'Knowledge, DSA & Dev Hub' },
                { id: 'projects', label: 'Project Evaluation (3 tiers)' },
                { id: 'system_design', label: 'System Design (5 scenarios)' },
              ]}
            />
          </div>
          {error && (
            <div className="mt-6 border border-sienna bg-sienna-wash px-5 py-3 text-[13.5px] text-sienna">
              {error}
            </div>
          )}
          {studioMode === 'projects' ? (
            <ProjectEvaluationStudio />
          ) : studioMode === 'system_design' ? (
            <SystemDesignStudio />
          ) : (
            <>
              {overview.projectComplexityLevel?.reason && (
                <div className="mt-6 border-l-2 border-amber bg-amber-wash/40 px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-[13.5px]">
                  <span className="text-ink">
                    <strong className="font-index text-[10.5px] uppercase text-amber-text mr-2">
                      Project Level: {overview.projectComplexityLevel.difficulty}
                    </strong>
                    {overview.projectComplexityLevel.reason}
                  </span>
                </div>
              )}
              {overview.latestDiagnosticOutcome && !overview.latestDiagnosticOutcome.passedGate && (
                <div className="mt-4 border border-rule bg-paper-elevated px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="text-[13.5px]">
                    <p className="font-index text-[10.5px] uppercase text-amber-text mb-0.5">
                      Latest Diagnostic: {overview.latestDiagnosticOutcome.percent}% (below 70% gate)
                    </p>
                    <p className="text-ink-secondary">
                      {overview.latestDiagnosticOutcome.bigTestTopics?.length
                        ? `Ready for your Big Mastery Test on: ${overview.latestDiagnosticOutcome.bigTestTopics.join(', ')}.`
                        : `Remediation roadmap active for: ${(overview.latestDiagnosticOutcome.failedTopics || []).join(', ')}.`}
                    </p>
                  </div>
                  {overview.latestDiagnosticOutcome.bigTestRecommended && (
                    <button
                      type="button"
                      disabled={busyAction === 'gen_big'}
                      onClick={() => handleStartBigTest(overview.latestDiagnosticOutcome.bigTestTopics)}
                      className="px-4 py-2 bg-ink text-paper text-[12.5px] font-medium rounded-[3px] cursor-pointer hover:opacity-90"
                    >
                      {busyAction === 'gen_big' ? 'Preparing…' : 'Take Big Mastery Test'}
                    </button>
                  )}
                </div>
              )}
              <EvaluationOverview
                overview={overview}
                busyAction={busyAction}
                onConnectGitHub={handleConnectGitHub}
                onConnectLeetCode={handleConnectLeetCode}
                onUploadMaterial={handleUploadMaterial}
                onDeleteMaterial={handleDeleteMaterial}
                onStartTrack={handleStartTrack}
                onInspectAttempt={(att) => setActiveDebrief(att)}
              />
            </>
          )}
        </>
      )}
    </AppShell>
  );
}
