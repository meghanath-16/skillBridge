import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Menu, X } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { Button } from './Button';
import { ThemeToggle } from './ThemeToggle';
import { EDITORIAL_EASE } from './MotionPrimitives';

const NAV_ITEMS = [
  { href: '/#uncertainty', label: 'Why SkillBridge' },
  { href: '/#capabilities', label: 'How it works' },
  { href: '/#opportunities', label: 'Opportunities' },
  { href: '/#students', label: 'For Students' },
  { href: '/#professionals', label: 'Professionals' },
];

export function Masthead({ onDiscover }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,border-color] duration-250 ${
        scrolled || mobileOpen
          ? 'bg-paper border-b border-rule'
          : 'bg-paper/92 border-b border-transparent'
      }`}
    >
      <div className="h-[3px] w-full bg-academic-ribbon" aria-hidden="true" />
      <div className="mx-auto flex h-[var(--header-height)] max-w-[var(--container-max)] items-center justify-between px-6 md:px-10 lg:px-14">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-ink hover:opacity-80 transition-opacity shrink-0"
        >
          <BrandMark className="h-[19px] w-[19px]" />
          <span className="font-editorial text-[20px] tracking-[-0.02em]">SkillBridge</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-8 text-[13.5px] text-ink-secondary">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="link-ink hover:text-ink transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3.5 sm:gap-5 shrink-0">
          <ThemeToggle />
          <Link
            to="/auth"
            className="hidden md:inline-flex link-ink text-[13.5px] text-ink-secondary hover:text-ink"
          >
            Sign in
          </Link>
          <Link
            to="/system"
            className={`hidden sm:inline-flex link-ink text-[13.5px] transition-colors ${
              location.pathname === '/system' ? 'text-amber-text font-medium' : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Design System
          </Link>

          {isHome ? (
            <Button size="sm" variant="primary" onClick={onDiscover} className="hidden sm:inline-flex">
              <span>Discover Your Path</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Button>
          ) : (
            <Link to="/" className="link-ink text-[13.5px] font-medium text-ink">
              Back to landing
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-[3px] border border-rule text-ink cursor-pointer"
          >
            {mobileOpen ? <X className="h-4 w-4" strokeWidth={1.4} /> : <Menu className="h-4 w-4" strokeWidth={1.4} />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
            aria-label="Mobile navigation"
            className="lg:hidden overflow-hidden border-b border-rule bg-paper px-6"
          >
            <div className="py-5 flex flex-col divide-y divide-rule-subtle">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-3.5 font-editorial text-[21px] text-ink hover:text-amber-text transition-colors"
                >
                  {item.label}
                </a>
              ))}
              <Link
                to="/system"
                onClick={() => setMobileOpen(false)}
                className="py-3.5 font-editorial text-[21px] text-ink-secondary hover:text-ink transition-colors"
              >
                Design System
              </Link>
              <div className="pt-5 pb-2">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  onClick={() => {
                    setMobileOpen(false);
                    onDiscover?.();
                  }}
                >
                  <span>Discover Your Path</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

export function Footer({ onDiscover }) {
  return (
    <footer className="border-t border-rule bg-paper text-ink">
      <div className="mx-auto max-w-[var(--container-max)] px-6 md:px-10 lg:px-14 pt-18 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-16 border-b border-rule-subtle">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5 text-ink mb-5">
              <BrandMark className="h-5 w-5" />
              <span className="font-editorial text-[22px] tracking-[-0.02em]">SkillBridge</span>
            </Link>
            <p className="max-w-[38ch] text-[14.5px] leading-[1.68] text-ink-secondary mb-7">
              A personal career growth atlas helping students and working professionals see clearly where they stand, identify the bridges that matter, and move forward deliberately.
            </p>
            <button
              type="button"
              onClick={onDiscover}
              className="link-ink text-[14px] font-medium text-amber-text hover:text-ink"
            >
              <span>Start mapping your direction</span>
              <ArrowRight className="h-3.5 w-3.5 link-arrow" strokeWidth={1.5} />
            </button>
          </div>

          {/* Product Navigation */}
          <div className="md:col-span-2 md:col-start-7">
            <p className="type-kicker text-ink-muted mb-5">Product</p>
            <ul className="space-y-3 text-[14px] text-ink-secondary">
              <li><Link to="/dashboard" className="hover:text-ink transition-colors">Dashboard</Link></li>
              <li><Link to="/skills" className="hover:text-ink transition-colors">Skill Analysis</Link></li>
              <li><Link to="/learn" className="hover:text-ink transition-colors">Learning Studio</Link></li>
              <li><Link to="/tutor" className="hover:text-ink transition-colors">AI Tutor</Link></li>
              <li><Link to="/assess" className="hover:text-ink transition-colors">Assessments</Link></li>
            </ul>
          </div>

          {/* Audiences */}
          <div className="md:col-span-2">
            <p className="type-kicker text-ink-muted mb-5">Workspace</p>
            <ul className="space-y-3 text-[14px] text-ink-secondary">
              <li><Link to="/match" className="hover:text-ink transition-colors">Job Matching</Link></li>
              <li><Link to="/analytics" className="hover:text-ink transition-colors">Analytics</Link></li>
              <li><Link to="/profile" className="hover:text-ink transition-colors">Profile</Link></li>
              <li><a href="/#students" className="hover:text-ink transition-colors">For Students</a></li>
              <li><a href="/#professionals" className="hover:text-ink transition-colors">Professionals</a></li>
            </ul>
          </div>

          {/* System & Information */}
          <div className="md:col-span-2">
            <p className="type-kicker text-ink-muted mb-5">Information</p>
            <ul className="space-y-3 text-[14px] text-ink-secondary">
              <li><Link to="/auth" className="hover:text-ink transition-colors">Sign in / Account</Link></li>
              <li><Link to="/onboarding" className="hover:text-ink transition-colors">Onboarding</Link></li>
              <li><Link to="/dashboard" className="hover:text-ink transition-colors">Dashboard</Link></li>
              <li><Link to="/system" className="hover:text-ink transition-colors">Design System</Link></li>
              <li><a href="/#capabilities" className="hover:text-ink transition-colors">Evidence Approach</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Colophon */}
        <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[12.5px] text-ink-muted">
          <p className="font-index text-[11px] uppercase">
            SkillBridge · Field Atlas Edition 2.0
          </p>
          <p>
            Crafted for calm clarity — illustrative path diagrams contain no fabricated user statistics.
          </p>
        </div>
      </div>
    </footer>
  );
}
