import { useEffect, useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { SectionKicker } from '../components/ui/Interactive';
import { EditorialEmptyState, EditorialErrorState, EditorialLoading } from '../components/ui/States';
import { fetchCareerReadiness, toggleOfficialCertification } from '../services/skillCareerApi';

export function CareerExplorerPage() {
  const [report, setReport] = useState(null);
  const [selectedTargetId, setSelectedTargetId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = (targetId = selectedTargetId) => {
    setLoading(true);
    setError('');
    fetchCareerReadiness(targetId)
      .then((res) => {
        setReport(res);
        setSelectedTargetId(res.target.id);
      })
      .catch((err) => {
        if (err.message?.includes('onboarding')) setReport(null);
        else setError(err.message);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleCert = async (cert) => {
    await toggleOfficialCertification(cert);
    load(selectedTargetId);
  };

  if (loading && !report) {
    return (
      <AppShell>
        <EditorialLoading label="Compiling career readiness intelligence…" />
      </AppShell>
    );
  }
  if (error && !report) {
    return (
      <AppShell>
        <EditorialErrorState message={error} onRetry={() => load(selectedTargetId)} />
      </AppShell>
    );
  }
  if (!report) {
    return (
      <AppShell>
        <EditorialEmptyState
          kicker="Career Readiness"
          title="Complete onboarding to map your target role."
          body="Compare your verified skills against 7 software engineering targets, prioritised roadmaps, and official certifications."
          ctaLabel="Begin onboarding"
          ctaTo="/onboarding"
        />
      </AppShell>
    );
  }

  return (
    <AppShell persistedIn="mongodb" userName={report.userName}>
      {/* Target Selector Across All 7 Career Targets */}
      <section className="pt-12 pb-10 border-b border-rule space-y-6">
        <SectionKicker index="Career Readiness" label="Evidence-Backed Targets" />
        <h1 className="type-display text-ink max-w-[22ch]">
          {report.target.title}
        </h1>
        <p className="type-body-lg text-ink-secondary max-w-[60ch]">
          {report.target.summary}
        </p>

        <div className="flex flex-wrap gap-2 pt-2">
          {report.allTargets.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => load(t.id)}
              aria-pressed={t.id === report.target.id}
              className={`px-3.5 py-2 text-[13px] border rounded-[2px] cursor-pointer transition-colors ${
                t.id === report.target.id
                  ? 'border-ink bg-ink text-paper'
                  : 'border-rule text-ink-secondary hover:border-ink hover:text-ink'
              }`}
            >
              {t.title}
            </button>
          ))}
        </div>
      </section>

      {/* Honest Readiness Matrix (4 Narrative Questions) */}
      <section className="grid grid-cols-1 md:grid-cols-2 border-b border-rule">
        <div className="py-10 md:pr-10 md:border-r border-rule border-b md:border-b-0 space-y-6">
          <div>
            <p className="type-kicker text-verdigris mb-2">What you already know (verified)</p>
            <p className="text-[15px] text-ink">
              {report.alreadyKnows.map((x) => x.skill).join(' · ') || 'Complete an assessment to verify strengths honestly.'}
            </p>
          </div>
          <div className="border-t border-rule-subtle pt-5">
            <p className="type-kicker text-ink mb-2">What you can independently build</p>
            <p className="text-[15px] text-ink">
              {report.independentlyBuilds.map((x) => x.skill).join(' · ') || 'Pass a practical Development Assessment to earn independent verification.'}
            </p>
          </div>
        </div>

        <div className="py-10 md:pl-10 space-y-6">
          <div>
            <p className="type-kicker text-amber-text mb-2">Weak fundamentals (detected, unverified)</p>
            <p className="text-[15px] text-ink-secondary">
              {report.weakFundamentals.map((x) => x.skill).join(' · ') || 'None flagged right now.'}
            </p>
          </div>
          <div className="border-t border-rule-subtle pt-5">
            <p className="type-kicker text-sienna mb-2">Missing competencies</p>
            <p className="text-[15px] text-ink-secondary">
              {report.missingSkills.map((x) => x.skill).join(' · ') || 'All core competencies for this target have evidence started.'}
            </p>
          </div>
        </div>
      </section>

      {/* Prioritised Roadmap Ordered by Prerequisites */}
      <section className="py-14 border-b border-rule">
        <SectionKicker index="Prioritised Roadmap" label="Prerequisite Order" className="mb-4" />
        <h2 className="type-section text-ink mb-6">What to do next, in order.</h2>
        {report.prioritizedRoadmap.length > 0 ? (
          <ol className="border-t border-rule divide-y divide-rule-subtle">
            {report.prioritizedRoadmap.map((step) => (
              <li key={step.skill} className="py-4 flex flex-wrap items-baseline justify-between gap-4">
                <div className="flex items-baseline gap-4">
                  <span className="font-index text-[11px] text-amber-text">0{step.order}</span>
                  <div>
                    <p className="text-[15.5px] font-medium text-ink">{step.action}</p>
                    <p className="text-[12.5px] text-ink-muted mt-0.5">
                      {step.priority}{step.prereq ? ` · Prerequisite: ${step.prereq}` : ' · Starting foundation'}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="font-editorial italic text-[19px] text-verdigris">
            All core competencies for {report.target.title} show strong evidence.
          </p>
        )}
      </section>

      {/* Recommended Projects Addressing Weaknesses */}
      <section className="py-14 border-b border-rule">
        <SectionKicker index="Targeted Builds" label="Address Weaknesses Directly" className="mb-4" />
        <h2 className="type-section text-ink mb-7">Recommended projects.</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {report.recommendedProjects.map((prj) => (
            <div key={prj.title} className="border border-rule bg-paper-elevated p-6 space-y-3">
              <p className="font-index text-[10.5px] uppercase text-amber-text">
                Targets: {prj.targets.join(' · ')}
              </p>
              <h3 className="font-editorial text-[24px] text-ink">{prj.title}</h3>
              <p className="text-[14.5px] leading-relaxed text-ink-secondary">{prj.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Official Certifications */}
      <section className="py-14 space-y-6">
        <SectionKicker index="Official Certifications" label="Verified Providers Only" />
        <h2 className="type-section text-ink">Relevant certifications.</h2>
        <div className="border-t border-rule divide-y divide-rule-subtle">
          {report.certifications.map((cert) => (
            <article key={cert.id} className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-[66ch]">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-index text-[10.5px] uppercase text-amber-text">{cert.difficulty}</span>
                  <span className="text-[12.5px] text-ink-muted">{cert.provider}</span>
                </div>
                <a
                  href={cert.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-editorial text-[23px] text-ink hover:underline"
                >
                  <span>{cert.title}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" strokeWidth={1.4} />
                </a>
                <p className="text-[13.5px] text-ink-secondary">{cert.eligibility}</p>
              </div>
              <Button
                variant={cert.completed ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => handleToggleCert(cert)}
                className="self-start lg:self-center shrink-0"
              >
                {cert.completed && <Check className="h-3.5 w-3.5" strokeWidth={2} />}
                <span>{cert.completed ? 'Completed' : 'Mark completed'}</span>
              </Button>
            </article>
          ))}
        </div>

        <p className="border-l-2 border-rule pl-4 text-[12.5px] italic font-editorial text-ink-muted pt-1">
          {report.disclaimer}
        </p>
      </section>
    </AppShell>
  );
}
