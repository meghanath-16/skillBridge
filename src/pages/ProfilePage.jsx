import { useEffect, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { EditorialInput, EditorialTextarea, EditorialSelect } from '../components/ui/Input';
import { SectionKicker } from '../components/ui/Interactive';
import { PROFICIENCY_LEVELS } from '../data/onboardingOptions';
import { fetchFullProfile, processResumeWithApi, saveFullProfile } from '../services/appApi';
import { EditorialEmptyState } from '../components/ui/States';
import { IntegrationsPanel } from '../components/profile/IntegrationsPanel';

const SECTIONS = [
  { id: 'personal', label: 'Personal information' },
  { id: 'integrations', label: 'Integrations (5)' },
  { id: 'goals', label: 'Career goals' },
  { id: 'resume', label: 'Resume' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'certifications', label: 'Certifications' },
];

export function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [persistedIn, setPersistedIn] = useState('local_preview');
  const [activeSection, setActiveSection] = useState('personal');
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [newProject, setNewProject] = useState({ title: '', description: '', techStack: '', url: '' });
  const [newCert, setNewCert] = useState({ title: '', issuer: '', year: '', credentialUrl: '' });
  const [processingResume, setProcessingResume] = useState(false);
  const [resumeStatus, setResumeStatus] = useState(null);

  useEffect(() => {
    fetchFullProfile().then((res) => {
      if (res?.profile) {
        setProfile({
          ...res.profile,
          resume: res.profile.resume || { filename: '', summary: '' },
          projects: res.profile.projects || [],
          certifications: res.profile.certifications || [],
          skills: res.profile.skills || [],
          studentInfo: res.profile.studentInfo || { degree: '', graduationYear: '' },
          professionalInfo: res.profile.professionalInfo || { currentRole: '', yearsExperience: '' },
          idealFuture: res.profile.idealFuture || { targetRoles: [], careerGoals: '' },
        });
        setPersistedIn(res.persistedIn);
      }
    });
  }, []);

  if (!profile) {
    return (
      <AppShell>
        <EditorialEmptyState
          kicker="Profile"
          title="Create your profile first."
          body="Complete onboarding to manage your resume, projects, certifications, and career goals here."
          ctaLabel="Start onboarding"
          ctaTo="/onboarding"
        />
      </AppShell>
    );
  }

  const handleProcessResume = async () => {
    const text = profile.resume.summary || '';
    if (text.trim().length < 30) {
      setResumeStatus({ error: 'Paste at least a few lines of resume text below before processing.' });
      return;
    }
    setProcessingResume(true);
    setResumeStatus(null);
    try {
      const res = await processResumeWithApi({
        filename: profile.resume.filename,
        resumeText: text,
      });
      setProfile((p) => ({
        ...p,
        skills: res.profile.skills || p.skills,
        resume: res.profile.resume || p.resume,
      }));
      setPersistedIn(res.persistedIn);
      setResumeStatus({
        message: `Extracted ${res.extractedCount} skill${res.extractedCount === 1 ? '' : 's'} into your profile (${res.aiSource === 'gemini' ? 'Gemini AI' : 'local parser'}).`,
      });
    } catch (err) {
      setResumeStatus({ error: err.message || 'Unable to process resume.' });
    } finally {
      setProcessingResume(false);
    }
  };

  const persist = async (next = profile) => {
    setSaving(true);
    try {
      const res = await saveFullProfile(next);
      setProfile(res.profile);
      setPersistedIn(res.persistedIn);
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 2600);
    } finally {
      setSaving(false);
    }
  };

  const addSkill = () => {
    const name = newSkill.trim();
    if (!name || profile.skills.some((s) => s.name.toLowerCase() === name.toLowerCase())) return;
    setProfile((p) => ({ ...p, skills: [...p.skills, { name, proficiency: 'working' }] }));
    setNewSkill('');
  };

  const addProject = () => {
    if (!newProject.title.trim()) return;
    setProfile((p) => ({
      ...p,
      projects: [...p.projects, { ...newProject, id: `prj_${Date.now()}` }],
    }));
    setNewProject({ title: '', description: '', techStack: '', url: '' });
  };

  const addCert = () => {
    if (!newCert.title.trim()) return;
    setProfile((p) => ({
      ...p,
      certifications: [...p.certifications, { ...newCert, id: `cert_${Date.now()}` }],
    }));
    setNewCert({ title: '', issuer: '', year: '', credentialUrl: '' });
  };

  return (
    <AppShell persistedIn={persistedIn} userName={profile.name}>
      <div className="pt-12 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Dossier Section Index */}
        <aside className="lg:col-span-3 lg:sticky lg:top-20">
          <SectionKicker index="Profile" label="Personal Dossier" className="mb-4" />
          <h1 className="font-editorial text-[32px] leading-tight text-ink mb-6">
            {profile.name || 'Your Dossier'}
          </h1>

          <nav aria-label="Profile sections" className="border-t border-rule divide-y divide-rule-subtle mb-8">
            {SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`flex w-full items-center justify-between py-3 text-left text-[14px] transition-colors cursor-pointer ${
                  activeSection === sec.id
                    ? 'text-ink font-medium pl-3 border-l-2 border-l-amber'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <span>{sec.label}</span>
              </button>
            ))}
          </nav>

          <div className="space-y-2">
            <Button variant="primary" size="md" onClick={() => persist()} disabled={saving} className="w-full">
              {savedFlag ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={1.8} />
                  <span>Saved</span>
                </>
              ) : (
                <span>{saving ? 'Saving…' : 'Save changes'}</span>
              )}
            </Button>
            <p className="text-[11.5px] font-index uppercase text-ink-muted text-center">
              {persistedIn === 'mongodb' ? 'Saved online' : 'Saved locally'}
            </p>
          </div>
        </aside>

        {/* Right Active Section Editor */}
        <section className="lg:col-span-9 lg:pl-10 lg:border-l border-rule max-w-[740px]">
          {activeSection === 'integrations' && <IntegrationsPanel />}
          {activeSection === 'personal' && (
            <div className="space-y-8">
              <h2 className="type-section text-ink border-b border-rule pb-4">Personal Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-7">
                <EditorialInput
                  label="Name"
                  value={profile.name || ''}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                />
                <EditorialInput
                  label="Email"
                  type="email"
                  value={profile.email || ''}
                  onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                />
                <EditorialSelect
                  label="Profile type"
                  value={profile.profileType}
                  onChange={(e) => setProfile((p) => ({ ...p, profileType: e.target.value }))}
                  options={[
                    { value: 'student', label: 'Student' },
                    { value: 'professional', label: 'Working professional' },
                  ]}
                />
                {profile.profileType === 'student' ? (
                  <>
                    <EditorialInput
                      label="Degree / program"
                      value={profile.studentInfo.degree || ''}
                      onChange={(e) =>
                        setProfile((p) => ({ ...p, studentInfo: { ...p.studentInfo, degree: e.target.value } }))
                      }
                    />
                    <EditorialInput
                      label="Graduation year"
                      value={profile.studentInfo.graduationYear || ''}
                      onChange={(e) =>
                        setProfile((p) => ({ ...p, studentInfo: { ...p.studentInfo, graduationYear: e.target.value } }))
                      }
                    />
                  </>
                ) : (
                  <>
                    <EditorialInput
                      label="Current role"
                      value={profile.professionalInfo.currentRole || ''}
                      onChange={(e) =>
                        setProfile((p) => ({ ...p, professionalInfo: { ...p.professionalInfo, currentRole: e.target.value } }))
                      }
                    />
                    <EditorialInput
                      label="Years of experience"
                      value={profile.professionalInfo.yearsExperience || ''}
                      onChange={(e) =>
                        setProfile((p) => ({ ...p, professionalInfo: { ...p.professionalInfo, yearsExperience: e.target.value } }))
                      }
                    />
                  </>
                )}
              </div>
            </div>
          )}

          {activeSection === 'goals' && (
            <div className="space-y-8">
              <h2 className="type-section text-ink border-b border-rule pb-4">Career Goals</h2>
              <EditorialInput
                label="Primary objective"
                value={profile.goal || ''}
                onChange={(e) => setProfile((p) => ({ ...p, goal: e.target.value }))}
              />
              <EditorialInput
                label="Target roles (comma separated)"
                value={(profile.idealFuture.targetRoles || []).join(', ')}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    idealFuture: {
                      ...p.idealFuture,
                      targetRoles: e.target.value.split(',').map((r) => r.trim()).filter(Boolean),
                    },
                  }))
                }
              />
              <EditorialTextarea
                label="Long-term aspiration"
                rows={4}
                value={profile.idealFuture.careerGoals || ''}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    idealFuture: { ...p.idealFuture, careerGoals: e.target.value },
                  }))
                }
              />
            </div>
          )}

          {activeSection === 'resume' && (
            <div className="space-y-8">
              <h2 className="type-section text-ink border-b border-rule pb-4">Resume</h2>
              <div className="border border-dashed border-rule bg-paper-elevated p-6">
                <label htmlFor="resume-file" className="type-kicker text-ink-muted block mb-3">
                  Attach resume file (stores filename metadata cleanly)
                </label>
                <input
                  id="resume-file"
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setProfile((p) => ({ ...p, resume: { ...p.resume, filename: file.name } }));
                    }
                  }}
                  className="text-[13.5px] text-ink-secondary file:mr-4 file:border file:border-rule file:bg-paper file:px-3.5 file:py-1.5 file:text-[12px] file:font-mono file:uppercase file:cursor-pointer"
                />
                {profile.resume.filename && (
                  <p className="mt-3 font-index text-[11.5px] text-verdigris">
                    Attached: {profile.resume.filename}
                  </p>
                )}
              </div>
              <EditorialTextarea
                label="Resume text / summary (parsed for skill extraction)"
                rows={6}
                placeholder="Paste your resume text or headline bullets to extract technologies into your profile…"
                value={profile.resume.summary || ''}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, resume: { ...p.resume, summary: e.target.value } }))
                }
              />
              <div className="flex flex-wrap items-center gap-4">
                <Button variant="secondary" onClick={handleProcessResume} disabled={processingResume}>
                  <span>{processingResume ? 'Processing resume…' : 'Process resume & extract skills'}</span>
                </Button>
                {resumeStatus?.message && (
                  <p className="text-[13px] text-verdigris">{resumeStatus.message}</p>
                )}
                {resumeStatus?.error && (
                  <p className="text-[13px] text-sienna">{resumeStatus.error}</p>
                )}
              </div>
            </div>
          )}

          {activeSection === 'skills' && (
            <div className="space-y-7">
              <h2 className="type-section text-ink border-b border-rule pb-4">Skills</h2>
              <div className="flex items-end gap-4">
                <EditorialInput
                  label="Add skill"
                  placeholder="e.g., TypeScript, Docker…"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                />
                <Button variant="secondary" onClick={addSkill}>
                  <Plus className="h-4 w-4" strokeWidth={1.5} />
                  <span>Add</span>
                </Button>
              </div>
              <ul className="border-t border-rule divide-y divide-rule-subtle">
                {profile.skills.map((sk) => (
                  <li key={sk.name} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-medium text-[15px] text-ink">{sk.name}</span>
                    <div className="flex items-center gap-2">
                      {PROFICIENCY_LEVELS.map((lvl) => (
                        <button
                          key={lvl.value}
                          type="button"
                          onClick={() =>
                            setProfile((p) => ({
                              ...p,
                              skills: p.skills.map((x) =>
                                x.name === sk.name ? { ...x, proficiency: lvl.value } : x,
                              ),
                            }))
                          }
                          className={`px-2 py-1 font-index text-[10px] uppercase border cursor-pointer ${
                            sk.proficiency === lvl.value
                              ? 'border-amber bg-amber-wash text-amber-text'
                              : 'border-rule-subtle text-ink-muted hover:text-ink'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        aria-label={`Remove ${sk.name}`}
                        onClick={() =>
                          setProfile((p) => ({
                            ...p,
                            skills: p.skills.filter((x) => x.name !== sk.name),
                          }))
                        }
                        className="ml-1 text-ink-muted hover:text-sienna cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.4} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {activeSection === 'projects' && (
            <div className="space-y-8">
              <h2 className="type-section text-ink border-b border-rule pb-4">Projects</h2>
              <div className="border border-rule bg-paper-elevated p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <EditorialInput label="Project title" value={newProject.title} onChange={(e) => setNewProject((p) => ({ ...p, title: e.target.value }))} />
                  <EditorialInput label="Technologies used" placeholder="e.g., Frontend, API, Database" value={newProject.techStack} onChange={(e) => setNewProject((p) => ({ ...p, techStack: e.target.value }))} />
                </div>
                <EditorialInput label="Repository / live link (optional)" value={newProject.url} onChange={(e) => setNewProject((p) => ({ ...p, url: e.target.value }))} />
                <EditorialTextarea label="Short description" rows={2} value={newProject.description} onChange={(e) => setNewProject((p) => ({ ...p, description: e.target.value }))} />
                <Button variant="secondary" size="sm" onClick={addProject}>
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Add project</span>
                </Button>
              </div>
              <ul className="divide-y divide-rule-subtle border-t border-rule">
                {profile.projects.map((prj) => (
                  <li key={prj.id} className="py-5 flex justify-between gap-4">
                    <div>
                      <h3 className="font-editorial text-[22px] text-ink">{prj.title}</h3>
                      {prj.techStack && <p className="font-index text-[10.5px] uppercase text-amber-text mt-1">{prj.techStack}</p>}
                      {prj.description && <p className="text-[14px] text-ink-secondary mt-2">{prj.description}</p>}
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${prj.title}`}
                      onClick={() => setProfile((p) => ({ ...p, projects: p.projects.filter((x) => x.id !== prj.id) }))}
                      className="text-ink-muted hover:text-sienna self-start cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.4} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {activeSection === 'certifications' && (
            <div className="space-y-8">
              <h2 className="type-section text-ink border-b border-rule pb-4">Certifications</h2>
              <div className="border border-rule bg-paper-elevated p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <EditorialInput label="Certification title" className="sm:col-span-2" value={newCert.title} onChange={(e) => setNewCert((c) => ({ ...c, title: e.target.value }))} />
                  <EditorialInput label="Year" placeholder="2026" value={newCert.year} onChange={(e) => setNewCert((c) => ({ ...c, year: e.target.value }))} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <EditorialInput label="Issuer" value={newCert.issuer} onChange={(e) => setNewCert((c) => ({ ...c, issuer: e.target.value }))} />
                  <EditorialInput label="Credential link (optional)" value={newCert.credentialUrl} onChange={(e) => setNewCert((c) => ({ ...c, credentialUrl: e.target.value }))} />
                </div>
                <Button variant="secondary" size="sm" onClick={addCert}>
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Add certification</span>
                </Button>
              </div>
              <ul className="divide-y divide-rule-subtle border-t border-rule">
                {profile.certifications.map((cert) => (
                  <li key={cert.id} className="py-4 flex justify-between gap-4">
                    <div>
                      <p className="font-editorial text-[21px] text-ink">{cert.title}</p>
                      <p className="font-index text-[11px] uppercase text-ink-muted mt-0.5">
                        {cert.issuer} {cert.year ? `· ${cert.year}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${cert.title}`}
                      onClick={() => setProfile((p) => ({ ...p, certifications: p.certifications.filter((x) => x.id !== cert.id) }))}
                      className="text-ink-muted hover:text-sienna cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.4} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
