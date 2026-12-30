export function BrandMark({ className = 'h-5 w-5', accent = 'var(--color-amber)' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="21" stroke="currentColor" strokeWidth="1.2" />
      <path d="M4.5 16.5 C8.5 9.5, 15.5 9.5, 19.5 16.5" stroke={accent} strokeWidth="1.6" />
      <circle cx="12" cy="11.2" r="1.6" fill="currentColor" />
    </svg>
  );
}
