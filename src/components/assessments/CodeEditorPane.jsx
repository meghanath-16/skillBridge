import { useRef } from 'react';
import { RotateCcw } from 'lucide-react';

export function CodeEditorPane({
  value,
  onChange,
  starterCode,
  fileLabel = 'solution.js',
  onReset,
}) {
  const gutterRef = useRef(null);
  const textRef = useRef(null);
  const lineCount = Math.max(12, String(value || '').split('\n').length + 2);

  const syncScroll = () => {
    if (gutterRef.current && textRef.current) {
      gutterRef.current.scrollTop = textRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = `${value.slice(0, start)}  ${value.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  return (
    <div className="flex flex-col h-full bg-obsidian text-obsidian-ink border border-obsidian-rule overflow-hidden">
      {/* Editor Tab Header */}
      <div className="flex items-center justify-between border-b border-obsidian-rule bg-obsidian-soft px-4 h-10 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-amber-glow" aria-hidden="true" />
          <span className="font-mono text-[12px] text-obsidian-ink">{fileLabel}</span>
          <span className="hidden sm:inline font-index text-[10px] uppercase text-obsidian-muted ml-2">
            Code Editor
          </span>
        </div>
        {starterCode !== undefined && (
          <button
            type="button"
            onClick={() => onReset?.(starterCode)}
            className="inline-flex items-center gap-1.5 font-index text-[10.5px] uppercase text-obsidian-muted hover:text-obsidian-ink cursor-pointer transition-colors"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.4} />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Gutter + Code Area */}
      <div className="flex flex-1 min-h-[260px] overflow-hidden relative">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-12 shrink-0 overflow-hidden bg-obsidian-soft/40 border-r border-obsidian-rule py-4 pr-2.5 text-right font-mono text-[12.5px] leading-[1.68] text-obsidian-muted/55 select-none"
        >
          {Array.from({ length: lineCount }).map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={textRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={syncScroll}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          aria-label={`Code editor for ${fileLabel}`}
          className="flex-1 resize-none bg-obsidian text-obsidian-ink py-4 px-4 font-mono text-[13px] leading-[1.68] focus:outline-none overflow-auto whitespace-pre"
        />
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between border-t border-obsidian-rule bg-obsidian-soft/70 px-4 h-7 shrink-0 font-index text-[10px] uppercase text-obsidian-muted">
        <span>Protected run environment</span>
        <span>{String(value || '').split('\n').length} lines</span>
      </div>
    </div>
  );
}
