/**
 * Seven bespoke architectural SVG emblems — one unique visual identity per destination.
 */
export function DestinationEmblem({ visualKey, className = 'h-7 w-7', stroke = 'currentColor', accent = 'var(--color-amber)' }) {
  switch (visualKey) {
    case 'foundations':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <rect x="6" y="21" width="20" height="5" stroke={stroke} strokeWidth="1.4" />
          <rect x="10" y="15" width="12" height="6" stroke={stroke} strokeWidth="1.4" />
          <line x1="16" y1="5" x2="16" y2="15" stroke={accent} strokeWidth="1.5" />
          <circle cx="16" cy="5.5" r="2" fill={accent} />
        </svg>
      );
    case 'frontend':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <rect x="4" y="6" width="24" height="20" stroke={stroke} strokeWidth="1.4" />
          <line x1="4" y1="11.5" x2="28" y2="11.5" stroke={stroke} strokeWidth="1.2" />
          <rect x="8" y="15" width="7" height="7" stroke={accent} strokeWidth="1.4" />
          <line x1="18" y1="16" x2="24" y2="16" stroke={stroke} strokeWidth="1.3" />
          <line x1="18" y1="20.5" x2="23" y2="20.5" stroke={stroke} strokeWidth="1.3" />
        </svg>
      );
    case 'backend':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M7 24 V13 C7 8.5, 25 8.5, 25 13 V24" stroke={stroke} strokeWidth="1.4" />
          <path d="M12 24 V16 C12 13.5, 20 13.5, 20 16 V24" stroke={accent} strokeWidth="1.4" />
          <line x1="5" y1="24" x2="27" y2="24" stroke={stroke} strokeWidth="1.4" />
          <circle cx="16" cy="7" r="1.8" fill={accent} />
        </svg>
      );
    case 'database':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <ellipse cx="16" cy="8.5" rx="9" ry="3.2" stroke={accent} strokeWidth="1.4" />
          <path d="M7 8.5 V23 C7 24.8, 11 26.2, 16 26.2 C21 26.2, 25 24.8, 25 23 V8.5" stroke={stroke} strokeWidth="1.4" />
          <path d="M7 15.8 C7 17.5, 11 19, 16 19 C21 19, 25 17.5, 25 15.8" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'systems':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <line x1="16" y1="7" x2="7.5" y2="22" stroke={stroke} strokeWidth="1.3" />
          <line x1="16" y1="7" x2="24.5" y2="22" stroke={stroke} strokeWidth="1.3" />
          <line x1="7.5" y1="22" x2="24.5" y2="22" stroke={accent} strokeWidth="1.3" strokeDasharray="2 2" />
          <circle cx="16" cy="7" r="3" fill={accent} />
          <circle cx="7.5" cy="22" r="2.8" fill="var(--color-paper-elevated)" stroke={stroke} strokeWidth="1.4" />
          <circle cx="24.5" cy="22" r="2.8" fill="var(--color-paper-elevated)" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'projects':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M6 25 L16 15 L26 25" stroke={stroke} strokeWidth="1.4" />
          <line x1="16" y1="15" x2="16" y2="25" stroke={stroke} strokeWidth="1.2" />
          <rect x="12.5" y="5.5" width="7" height="7" transform="rotate(45 16 9)" fill={accent} />
          <line x1="4" y1="25" x2="28" y2="25" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'ready':
    default:
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
          <path d="M4 22 C9 12, 23 12, 28 22" stroke={accent} strokeWidth="1.7" />
          <line x1="4" y1="22" x2="28" y2="22" stroke={stroke} strokeWidth="1.4" />
          <line x1="16" y1="5" x2="16" y2="11" stroke={stroke} strokeWidth="1.4" />
          <line x1="13" y1="8" x2="19" y2="8" stroke={stroke} strokeWidth="1.4" />
          <circle cx="16" cy="14.5" r="2" fill={stroke} />
        </svg>
      );
  }
}
