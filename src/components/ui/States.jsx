import { ArrowRight, RotateCcw } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { Button, ButtonLink } from './Button';

export function EditorialLoading({ label = 'Opening your atlas…' }) {
  return (
    <div
      className="min-h-[55vh] flex flex-col items-center justify-center gap-4 px-6 text-center"
      role="status"
      aria-live="polite"
    >
      <BrandMark className="h-6 w-6 opacity-75 animate-pulse" />
      <p className="type-kicker text-ink-muted">{label}</p>
    </div>
  );
}

export function EditorialEmptyState({
  kicker = 'SkillBridge',
  title,
  body,
  ctaLabel = 'Begin onboarding',
  ctaTo = '/onboarding',
}) {
  return (
    <div className="mx-auto max-w-[540px] py-20 px-6 text-center">
      <svg
        viewBox="0 0 180 48"
        className="mx-auto mb-7 h-11 w-44 text-rule"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M10 38 C52 10, 128 10, 170 38"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
        <circle cx="18" cy="33" r="3" fill="var(--color-ink)" />
        <circle cx="90" cy="17" r="3.5" stroke="var(--color-amber)" strokeWidth="1.5" fill="var(--color-paper)" />
        <rect x="157" y="28" width="8" height="8" transform="rotate(45 161 32)" stroke="var(--color-ink-muted)" strokeWidth="1.1" />
      </svg>
      <p className="type-kicker text-amber-text mb-3">{kicker}</p>
      <h1 className="type-section text-ink mb-4">{title}</h1>
      <p className="type-body text-ink-secondary mb-8">{body}</p>
      <ButtonLink to={ctaTo} variant="primary" size="lg">
        <span>{ctaLabel}</span>
        <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
      </ButtonLink>
    </div>
  );
}

export function EditorialErrorState({ message, onRetry }) {
  return (
    <div
      className="mx-auto max-w-[540px] my-16 border border-sienna bg-sienna-wash p-8 text-center"
      role="alert"
    >
      <p className="type-kicker text-sienna mb-2">Unable to load</p>
      <p className="text-[15px] leading-relaxed text-ink mb-6">
        {message || 'Something interrupted the request. Check your connection and try again.'}
      </p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.4} />
          <span>Retry</span>
        </Button>
      )}
    </div>
  );
}
