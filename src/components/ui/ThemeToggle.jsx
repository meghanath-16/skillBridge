import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export function ThemeToggle({ className = '', showLabel = false }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`inline-flex items-center justify-center gap-1.5 h-8 rounded-[3px] border border-rule bg-paper-elevated px-2 text-ink-secondary hover:text-ink hover:border-amber transition-colors cursor-pointer shrink-0 ${className}`}
    >
      {isDark ? (
        <Sun className="h-[15px] w-[15px] text-amber-glow" strokeWidth={1.6} />
      ) : (
        <Moon className="h-[15px] w-[15px] text-amber-text" strokeWidth={1.6} />
      )}
      {showLabel && (
        <span className="font-index text-[10.5px] uppercase">{isDark ? 'Light' : 'Dark'}</span>
      )}
    </button>
  );
}
