import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LogOut } from 'lucide-react';
import { BrandMark } from '../components/ui/BrandMark';
import { Button } from '../components/ui/Button';
import { EditorialInput } from '../components/ui/Input';
import { SegmentedTabs, SectionKicker } from '../components/ui/Interactive';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import {
  clearAuthSession,
  fetchCurrentUser,
  getStoredAuthUser,
  loginAccount,
  signupAccount,
} from '../services/authApi';

export function AuthPage() {
  const navigate = useNavigate();
  const [existingUser, setExistingUser] = useState(() => getStoredAuthUser());
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profileType, setProfileType] = useState('student');
  const [socialHandles, setSocialHandles] = useState({
    github: '',
    leetcode: '',
    linkedin: '',
    kaggle: '',
    hackerrank: '',
  });
  const [showHandles, setShowHandles] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchCurrentUser().then((user) => {
      setExistingUser(user);
    });
  }, []);

  const updateHandle = (key, val) => setSocialHandles((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim().toLowerCase();
    if (mode === 'signup' && name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setBusy(true);
    const hasAnyHandle = Object.values(socialHandles).some((v) => v.trim());
    const optionalHandles = showHandles && hasAnyHandle ? socialHandles : undefined;
    try {
      const user =
        mode === 'signup'
          ? await signupAccount({ name: name.trim(), email: cleanEmail, password, profileType, socialHandles: optionalHandles })
          : await loginAccount({ email: cleanEmail, password, socialHandles: optionalHandles });
      setExistingUser(user);
      navigate(mode === 'signup' ? '/onboarding' : '/dashboard');
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    clearAuthSession();
    setExistingUser(null);
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-paper text-ink">
      {/* Left Calm Form Sheet */}
      <main className="lg:col-span-7 flex flex-col justify-between px-6 md:px-12 lg:px-20 py-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-ink">
            <BrandMark className="h-[18px] w-[18px]" />
            <span className="font-editorial text-[19px]">SkillBridge</span>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/" className="inline-flex items-center gap-1.5 text-[13px] text-ink-secondary hover:text-ink">
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.4} />
              <span>Back</span>
            </Link>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[420px] py-16">
          {existingUser ? (
            <div className="space-y-6">
              <SectionKicker index="Account" label="Signed in" />
              <h1 className="type-section text-ink">{existingUser.name}</h1>
              <p className="text-[14.5px] text-ink-secondary">{existingUser.email}</p>
              <div className="flex flex-wrap gap-3 pt-4">
                <Button variant="primary" onClick={() => navigate('/dashboard')}>
                  <span>Open dashboard</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
                <Button variant="secondary" onClick={handleLogout}>
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.4} />
                  <span>Sign out</span>
                </Button>
              </div>
            </div>
          ) : (
            <>
              <SectionKicker index="Account" label="Sync across devices" className="mb-5" />
              <h1 className="type-display text-ink mb-6">
                {mode === 'login' ? 'Welcome back.' : 'Keep your atlas close.'}
              </h1>

              <SegmentedTabs
                layoutId="auth-mode"
                activeId={mode}
                onChange={(v) => {
                  setMode(v);
                  setError('');
                }}
                tabs={[
                  { id: 'login', label: 'Sign in' },
                  { id: 'signup', label: 'Create account' },
                ]}
                className="mb-8"
              />

              <form onSubmit={handleSubmit} className="space-y-6">
                {mode === 'signup' && (
                  <>
                    <EditorialInput
                      label="Full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your preferred name"
                      required
                    />
                    <div className="flex gap-3">
                      {['student', 'professional'].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setProfileType(t)}
                          aria-pressed={profileType === t}
                          className={`flex-1 py-2 font-index text-[11px] uppercase border rounded-[2px] cursor-pointer ${
                            profileType === t
                              ? 'border-ink bg-ink text-paper'
                              : 'border-rule text-ink-secondary hover:border-ink'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <EditorialInput
                  label="Email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
                <div className="relative">
                  <EditorialInput
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'Minimum 8 characters' : 'Your password'}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-0 bottom-2.5 p-1 text-ink-muted hover:text-ink cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" strokeWidth={1.5} /> : <Eye className="h-4 w-4" strokeWidth={1.5} />}
                  </button>
                </div>

                {/* Social & Coding Handles — strictly optional & collapsed by default on both sign in and sign up */}
                <div className="border-t border-rule-subtle pt-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="type-kicker text-amber-text">
                      Social &amp; Coding Profiles (Optional)
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowHandles((v) => !v)}
                      aria-expanded={showHandles}
                      className="font-index text-[10px] uppercase text-ink-secondary hover:text-ink border border-rule px-2.5 py-1 rounded-[2px] cursor-pointer transition-colors"
                    >
                      {showHandles ? 'Hide' : mode === 'signup' ? 'Add now' : 'Update handles'}
                    </button>
                  </div>
                  {!showHandles ? (
                    <p className="text-[12.5px] text-ink-muted">
                      Skip for now — you can connect GitHub, LeetCode, HackerRank, Kaggle, or LinkedIn anytime in Profile.
                    </p>
                  ) : (
                    <>
                      <p className="text-[12.5px] text-ink-secondary">
                        All fields are optional. Adding GitHub lets SkillBridge analyze your repositories and match assignment difficulty to your code level.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <EditorialInput
                          label="GitHub (optional)"
                          value={socialHandles.github}
                          onChange={(e) => updateHandle('github', e.target.value)}
                          placeholder="username"
                        />
                        <EditorialInput
                          label="LeetCode (optional)"
                          value={socialHandles.leetcode}
                          onChange={(e) => updateHandle('leetcode', e.target.value)}
                          placeholder="username"
                        />
                        <EditorialInput
                          label="HackerRank (optional)"
                          value={socialHandles.hackerrank}
                          onChange={(e) => updateHandle('hackerrank', e.target.value)}
                          placeholder="username"
                        />
                        <EditorialInput
                          label="Kaggle (optional)"
                          value={socialHandles.kaggle}
                          onChange={(e) => updateHandle('kaggle', e.target.value)}
                          placeholder="username"
                        />
                      </div>
                      <EditorialInput
                        label="LinkedIn URL (optional)"
                        value={socialHandles.linkedin}
                        onChange={(e) => updateHandle('linkedin', e.target.value)}
                        placeholder="https://linkedin.com/in/your-handle"
                      />
                    </>
                  )}
                </div>

                {error && (
                  <p className="text-[13.5px] text-sienna" role="alert">
                    {error}
                  </p>
                )}

                <Button type="submit" variant="primary" size="lg" disabled={busy} className="w-full">
                  <span>
                    {busy
                      ? 'Working…'
                      : mode === 'login'
                        ? 'Sign in to SkillBridge'
                        : 'Create account'}
                  </span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              </form>
            </>
          )}
        </div>

        <p className="font-index text-[10.5px] uppercase text-ink-muted">
          Private &amp; encrypted account storage
        </p>
      </main>

      {/* Right Obsidian Editorial Plate */}
      <aside className="hidden lg:flex lg:col-span-5 bg-obsidian bg-obsidian-grain text-obsidian-ink p-14 flex-col justify-between border-l border-obsidian-rule">
        <p className="type-kicker text-amber-glow">SkillBridge Atlas</p>
        <div>
          <svg viewBox="0 0 280 120" className="w-full max-w-[260px] mb-10" fill="none" aria-hidden="true">
            <path d="M8 96 C90 22, 190 22, 272 96" stroke="var(--color-obsidian-rule)" strokeWidth="1.2" strokeDasharray="4 6" />
            <path d="M8 96 C90 22, 190 22, 232 62" stroke="var(--color-amber-glow)" strokeWidth="2.2" />
            <circle cx="14" cy="91" r="4" fill="var(--color-verdigris-light)" />
            <circle cx="232" cy="62" r="5.5" fill="var(--color-obsidian)" stroke="var(--color-amber-glow)" strokeWidth="2" />
          </svg>
          <blockquote className="font-editorial italic text-[28px] leading-[1.3] mb-4">
            “Your future self is built by what you do today.”
          </blockquote>
          <p className="text-[14px] text-obsidian-muted leading-relaxed">
            Creating an account saves your onboarding answers, assessments, learning tracker, and portfolio securely across devices.
          </p>
        </div>
        <p className="font-index text-[10.5px] uppercase text-obsidian-muted">
          No fake metrics · Honest progress
        </p>
      </aside>
    </div>
  );
}
