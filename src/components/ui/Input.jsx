import { useId } from 'react';

export function EditorialInput({
  label,
  hint,
  error,
  inverted = false,
  className = '',
  ...props
}) {
  const id = useId();
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className={`type-kicker block mb-2 ${
            inverted ? 'text-obsidian-muted' : 'text-ink-muted'
          }`}
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={id}
          className={`peer w-full border-0 border-b bg-transparent py-2.5 text-[16px] font-editorial placeholder:italic focus:outline-none transition-colors ${
            inverted
              ? 'border-obsidian-rule text-obsidian-ink placeholder:text-obsidian-muted/70 focus:border-amber-glow'
              : 'border-rule text-ink placeholder:text-ink-muted/80 focus:border-ink'
          }`}
          {...props}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] origin-left scale-x-0 transition-transform duration-300 peer-focus:scale-x-100 ${
            inverted ? 'bg-amber-glow' : 'bg-amber'
          }`}
        />
      </div>
      {error ? (
        <p className="mt-1.5 text-[12px] text-sienna">{error}</p>
      ) : hint ? (
        <p className={`mt-1.5 text-[12px] ${inverted ? 'text-obsidian-muted' : 'text-ink-muted'}`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function EditorialTextarea({
  label,
  hint,
  rows = 3,
  className = '',
  ...props
}) {
  const id = useId();
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label htmlFor={id} className="type-kicker text-ink-muted block mb-2">
          {label}
        </label>
      )}
      <div className="relative">
        <textarea
          id={id}
          rows={rows}
          className="peer w-full resize-none border-0 border-b border-rule bg-transparent py-2.5 text-[17px] leading-relaxed font-editorial text-ink placeholder:italic placeholder:text-ink-muted/80 focus:border-ink focus:outline-none transition-colors"
          {...props}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] bg-amber origin-left scale-x-0 transition-transform duration-300 peer-focus:scale-x-100"
        />
      </div>
      {hint && <p className="mt-1.5 text-[12px] text-ink-muted">{hint}</p>}
    </div>
  );
}

export function EditorialSelect({ label, options = [], className = '', ...props }) {
  const id = useId();
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label htmlFor={id} className="type-kicker text-ink-muted block mb-2">
          {label}
        </label>
      )}
      <select
        id={id}
        className="w-full border-0 border-b border-rule bg-transparent py-2.5 pr-6 text-[16px] font-editorial text-ink focus:border-ink focus:outline-none cursor-pointer transition-colors"
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-paper text-ink">
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
