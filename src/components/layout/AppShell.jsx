import { Link, NavLink } from 'react-router-dom';
import { BrandMark } from '../ui/BrandMark';
import { StatusMark } from '../ui/Interactive';
import { NotificationsTrigger } from './NotificationsDrawer';
import { ThemeToggle } from '../ui/ThemeToggle';

const APP_LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/github', label: 'GitHub' },
  { to: '/skills', label: 'Skills' },
  { to: '/learn', label: 'Learn' },
  { to: '/tutor', label: 'Tutor' },
  { to: '/assess', label: 'Assess' },
  { to: '/match', label: 'Match' },
  { to: '/analytics', label: 'Analytics' },
];

export function AppShell({
  children,
  persistedIn,
  userName = '',
  fullBleed = false,
}) {
  const initials = (userName || 'SB')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'SB';

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <a
        href="#app-main"
        className="sr-only-focusable fixed left-4 top-4 z-50 bg-ink px-4 py-2 text-[13px] text-paper"
      >
        Skip to content
      </a>

      {/* Quiet 55px Modern Academy Top Bar with Colorful Educational Ribbon */}
      <header className="sticky top-0 z-30 h-[55px] border-b border-rule bg-paper">
        <div className="h-[3px] w-full bg-academic-ribbon" aria-hidden="true" />
        <div className="mx-auto flex h-[52px] max-w-[var(--container-max)] items-center justify-between gap-4 px-5 md:px-10 lg:px-14">
          <Link to="/" className="inline-flex items-center gap-2 text-ink shrink-0">
            <BrandMark className="h-[18px] w-[18px]" />
            <span className="font-editorial text-[18px] tracking-[-0.02em]">SkillBridge</span>
          </Link>

          <nav
            aria-label="Application navigation"
            className="hidden lg:flex h-full items-stretch gap-6"
          >
            {APP_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative flex items-center text-[13px] transition-colors whitespace-nowrap ${
                    isActive
                      ? 'text-ink font-medium'
                      : 'text-ink-secondary hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-amber"
                        aria-hidden="true"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3.5 shrink-0">
            {persistedIn && (
              <StatusMark
                status={persistedIn === 'mongodb' ? 'verified' : 'developing'}
                labelOverride={persistedIn === 'mongodb' ? 'Synced' : 'Local'}
                className="hidden xl:inline-flex"
              />
            )}
            <ThemeToggle />
            <NotificationsTrigger />
            <Link
              to="/auth"
              className="hidden sm:inline text-[12.5px] text-ink-secondary hover:text-ink transition-colors"
            >
              Account
            </Link>
            <NavLink
              to="/profile"
              aria-label="Profile and portfolio"
              className={({ isActive }) =>
                `flex h-8 w-8 items-center justify-center rounded-full border font-index text-[10.5px] transition-colors ${
                  isActive
                    ? 'border-amber bg-amber-wash text-amber-text font-medium'
                    : 'border-rule bg-paper-sunken text-ink hover:border-ink'
                }`
              }
            >
              {initials}
            </NavLink>
          </div>
        </div>
      </header>

      {/* Scrollable Compact Mobile/Tablet Folio Strip */}
      <nav
        aria-label="Compact navigation"
        className="lg:hidden sticky top-[55px] z-20 flex overflow-x-auto border-b border-rule-subtle bg-paper px-4 gap-5 h-11 items-stretch"
      >
        {[...APP_LINKS, { to: '/profile', label: 'Profile' }].map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `relative flex items-center text-[12.5px] whitespace-nowrap shrink-0 ${
                isActive ? 'text-ink font-medium' : 'text-ink-secondary'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span>{item.label}</span>
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-amber"
                    aria-hidden="true"
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <main
        id="app-main"
        className={
          fullBleed
            ? 'flex-1'
            : 'flex-1 mx-auto w-full max-w-[var(--container-max)] px-5 md:px-10 lg:px-14 pb-20'
        }
      >
        {children}
      </main>
    </div>
  );
}
