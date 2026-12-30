import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileSearch } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { EditorialInput } from '../components/ui/Input';
import { SectionKicker } from '../components/ui/Interactive';
import { fetchJobMatchHistory, runJobMatchAnalysis } from '../services/appApi';

const SAMPLE_JD = `We are seeking a Full-Stack Software Engineer to build and ship accessible React interfaces and resilient REST APIs in Node.js and Express.
- Strong experience with JavaScript, React, HTML & CSS, and Git version control.
- Familiarity with MongoDB or SQL schema design and writing automated testing suites.
- Experience with Docker and basic system design is a strong plus.
- Collaborate calmly with designers and engineers to own end-to-end features.`;

export function JobMatchingPage() {
  const [roleTitle, setRoleTitle] = useState('');
  const [company, setCompany] = useState('');
  const [description, setDescription] = useState('');
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [userName, setUserName] = useState('');
  const [persistedIn, setPersistedIn] = useState('local_preview');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchJobMatchHistory().then((res) => {
      setHistory(res.history || []);
      setUserName(res.userName || '');
      setPersistedIn(res.persistedIn || 'local_preview');
      if (res.history?.[0]) setReport(res.history[0]);
    });
  }, []);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (description.trim().length < 30) {
      setError('Paste at least a short paragraph from a job description to analyze.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await runJobMatchAnalysis({ roleTitle, company, description });
      setReport(res.report);
      setPersistedIn(res.persistedIn);
      setHistory((prev) => [res.report, ...prev]);
    } catch (err) {
      setError(err.message || 'Unable to analyze description.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell persistedIn={persistedIn} userName={userName}>
      <section className="pt-12 pb-9 border-b border-rule flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <SectionKicker index="Job Matching" label="Paste & diagnose" className="mb-4" />
          <h1 className="type-display text-ink max-w-[20ch]">
            Read any role description with clarity.
          </h1>
          <p className="mt-3 type-body text-ink-secondary max-w-[54ch]">
            Compare real postings directly against your current SkillBridge inventory — separating strong overlap, developing skills, and calm preparation steps.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setRoleTitle('Full-Stack Software Engineer');
            setCompany('Sample Posting');
            setDescription(SAMPLE_JD);
          }}
          className="link-ink text-[13.5px] text-amber-text hover:text-ink self-start md:self-auto"
        >
          Load sample job description
        </button>
      </section>

      {/* Two-Pane Analysis Desk */}
      <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-rule">
        {/* Left Paste Sheet */}
        <form onSubmit={handleAnalyze} className="lg:col-span-5 lg:pr-10 lg:border-r border-rule py-10 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <EditorialInput
              label="Role title"
              placeholder="e.g., Backend Engineer"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
            />
            <EditorialInput
              label="Company (optional)"
              placeholder="e.g., Linear"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="jd-paste" className="type-kicker text-ink-muted block mb-2">
              Paste job description
            </label>
            <textarea
              id="jd-paste"
              rows={11}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paste the responsibilities and requirements straight from any role posting…"
              className="w-full border border-rule bg-paper-elevated p-4 text-[14.5px] leading-relaxed text-ink placeholder:italic placeholder:text-ink-muted focus:border-ink focus:outline-none"
            />
          </div>

          {error && <p className="text-[13.5px] text-sienna">{error}</p>}

          <Button type="submit" variant="primary" size="lg" disabled={loading} className="w-full">
            <FileSearch className="h-4 w-4" strokeWidth={1.5} />
            <span>{loading ? 'Reading description…' : 'Analyze against my skills'}</span>
          </Button>
        </form>

        {/* Right Diagnostic Report */}
        <div className="lg:col-span-7 lg:pl-12 py-10 border-t lg:border-t-0 border-rule">
          {!report ? (
            <div className="h-full flex flex-col justify-center py-12">
              <p className="font-editorial italic text-[24px] text-ink-muted mb-3">
                Paste a posting on the left to generate your grounded overlap report.
              </p>
              <p className="text-[14px] text-ink-secondary max-w-[44ch]">
                Every match points straight to the technologies you already recorded in your onboarding or Profile.
              </p>
            </div>
          ) : (
            <div className="space-y-9">
              <div className="border-b border-rule pb-5 flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <p className="type-kicker text-amber-text mb-1">Match Report</p>
                  <h2 className="type-section text-ink">
                    {report.roleTitle}
                    {report.company && <span className="text-ink-muted font-normal"> · {report.company}</span>}
                  </h2>
                </div>
                <span className="font-index text-[11px] uppercase text-ink-muted">
                  {(report.strongMatches?.length || 0) + (report.partialMatches?.length || 0)} overlapping ·{' '}
                  {report.missingSkills?.length || 0} missing
                </span>
              </div>

              {/* Three Distinct Match Bands */}
              <div className="space-y-7">
                <div>
                  <p className="type-kicker text-verdigris mb-3">
                    Strong skill matches ({report.strongMatches?.length || 0})
                  </p>
                  {report.strongMatches?.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {report.strongMatches.map((m) => (
                        <span key={m.name} className="border border-verdigris bg-verdigris-wash px-3 py-1.5 text-[13.5px] text-verdigris">
                          {m.name} <span className="font-index text-[10px] uppercase opacity-80 ml-1">({m.userLevel})</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[13.5px] italic font-editorial text-ink-muted">
                      No proficient/advanced matches detected in this description yet.
                    </p>
                  )}
                </div>

                <div>
                  <p className="type-kicker text-amber-text mb-3">
                    Partial matches ({report.partialMatches?.length || 0})
                  </p>
                  {report.partialMatches?.length > 0 ? (
                    <ul className="divide-y divide-rule-subtle border-y border-rule-subtle">
                      {report.partialMatches.map((m) => (
                        <li key={m.name} className="py-3 flex flex-wrap justify-between gap-2 text-[14px]">
                          <span className="font-medium text-ink">{m.name}</span>
                          <span className="text-ink-secondary">{m.note}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[13.5px] italic font-editorial text-ink-muted">None identified.</p>
                  )}
                </div>

                <div>
                  <p className="type-kicker text-sienna mb-3">
                    Missing skills ({report.missingSkills?.length || 0})
                  </p>
                  {report.missingSkills?.length > 0 ? (
                    <ul className="divide-y divide-rule-subtle border-y border-rule-subtle">
                      {report.missingSkills.map((m) => (
                        <li key={m.name} className="py-3.5">
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="font-medium text-[14.5px] text-ink">{m.name}</span>
                            <span className="font-index text-[10px] uppercase text-sienna">{m.priority}</span>
                          </div>
                          <p className="text-[13.5px] text-ink-secondary mt-1">{m.rationale}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[13.5px] italic font-editorial text-verdigris">
                      You already cover every detected core technology in this description.
                    </p>
                  )}
                </div>
              </div>

              {/* Important Requirements */}
              {report.importantRequirements?.length > 0 && (
                <div className="border-t border-rule-subtle pt-6">
                  <p className="type-kicker text-ink-muted mb-3">Important requirements extracted</p>
                  <ul className="space-y-2 text-[14px] text-ink-secondary">
                    {report.importantRequirements.map((req, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="font-index text-[10.5px] text-ink-muted pt-1">0{i + 1}</span>
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Preparation Recommendations */}
              <div className="border border-rule bg-paper-sunken p-6 space-y-4">
                <p className="type-kicker text-ink">Preparation recommendations</p>
                <div className="divide-y divide-rule-subtle">
                  {(report.recommendations || []).map((rec) => (
                    <div key={rec.title} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-baseline justify-between gap-3">
                      <div>
                        <p className="font-medium text-[14.5px] text-ink">{rec.title}</p>
                        <p className="text-[13px] text-ink-secondary mt-0.5">{rec.detail}</p>
                      </div>
                      <Link to={rec.actionPath || '/learn'} className="link-ink text-[13px] text-amber-text shrink-0">
                        <span>Open</span>
                        <ArrowRight className="h-3.5 w-3.5 link-arrow" strokeWidth={1.4} />
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Recent Analyses Ledger */}
      {history.length > 0 && (
        <section className="py-10">
          <p className="type-kicker text-ink-muted mb-4">Saved analyses ({history.length})</p>
          <div className="border-t border-rule divide-y divide-rule-subtle">
            {history.slice(0, 6).map((item, i) => (
              <button
                key={item._id || i}
                type="button"
                onClick={() => setReport(item)}
                className="flex w-full items-baseline justify-between gap-4 py-3.5 text-left hover:bg-paper-sunken/60 px-2 -mx-2 transition-colors cursor-pointer"
              >
                <span className="font-editorial text-[20px] text-ink">
                  {item.roleTitle}
                  {item.company ? <span className="text-ink-muted"> · {item.company}</span> : ''}
                </span>
                <span className="font-index text-[11px] text-ink-muted">
                  {(item.strongMatches?.length || 0) + (item.partialMatches?.length || 0)} matched · {item.missingSkills?.length || 0} missing
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </AppShell>
  );
}
