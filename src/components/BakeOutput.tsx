import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { BakeFormat, BakeOptions, BakeResult } from '../types/physics';
import { exactBytes, formatBytes } from '../utils/formatBytes';

interface BakeOutputProps {
  result: BakeResult | null;
  options: BakeOptions;
  recording: boolean;
  onOptionsChange: (patch: Partial<BakeOptions>) => void;
  onPreview: () => void;
  onDownload: (kind: 'primary' | 'html') => void;
}

/* ------------------------------------------------------------------ */
/* Lightweight syntax highlighter (no dependencies)                    */
/* ------------------------------------------------------------------ */

const CSS_RE =
  /(\/\*.*?\*\/)|(@[\w-]+)|(\.[\w-]+)|([a-z-]+(?=\s*:))|(cubic-bezier|translate3d|rotate|both|none|reduce)|(-?\d+(?:\.\d+)?(?:px|ms|deg|%)?)|([{}:;,()])/g;
const JS_RE =
  /(\/\/.*$)|('[^']*'|`[^`]*`)|\b(const|let|if|return|true|false|null|new|else)\b|([A-Za-z_$][\w$]*(?=\())|(\b\d+(?:\.\d+)?\b)|([{}()[\];,.:=?])/g;

function highlightLine(line: string, format: BakeFormat): ReactNode {
  const re = format === 'css' ? CSS_RE : JS_RE;
  re.lastIndex = 0;
  const out: ReactNode[] = [];
  let cursor = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(line))) {
    if (m.index > cursor) out.push(<span key={k++}>{line.slice(cursor, m.index)}</span>);
    const text = m[0];
    let cls = 'text-code-punct';
    if (format === 'css') {
      if (m[1]) cls = 'text-code-comment';
      else if (m[2]) cls = 'text-code-keyword';
      else if (m[3]) cls = 'text-code-selector';
      else if (m[4]) cls = 'text-code-prop';
      else if (m[5]) cls = 'text-code-fn';
      else if (m[6]) cls = 'text-code-value';
      else if (m[7]) cls = 'text-code-punct';
    } else {
      if (m[1]) cls = 'text-code-comment';
      else if (m[2]) cls = 'text-code-string';
      else if (m[3]) cls = 'text-code-keyword';
      else if (m[4]) cls = 'text-code-fn';
      else if (m[5]) cls = 'text-code-value';
      else if (m[6]) cls = 'text-code-punct';
    }
    out.push(
      <span key={k++} className={cls}>
        {text}
      </span>,
    );
    cursor = m.index + text.length;
  }
  if (cursor < line.length) out.push(<span key={k++}>{line.slice(cursor)}</span>);
  return out.length ? out : ' ';
}

/* ------------------------------------------------------------------ */
/* Small inline icons                                                  */
/* ------------------------------------------------------------------ */

const IconCopy = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);
const IconCheck = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);
const IconDownload = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16" />
  </svg>
);
const IconPlay = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 4.5v15l13-7.5-13-7.5Z" />
  </svg>
);

/* ------------------------------------------------------------------ */
/* Panel                                                               */
/* ------------------------------------------------------------------ */

const FORMATS: Array<{ id: BakeFormat; label: string }> = [
  { id: 'css', label: 'CSS keyframes' },
  { id: 'waapi', label: 'WAAPI' },
];

export default function BakeOutput({
  result,
  options,
  recording,
  onOptionsChange,
  onPreview,
  onDownload,
}: BakeOutputProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const copy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.code);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = result.code;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  const lines = result ? result.code.replace(/\n$/, '').split('\n') : [];
  const activeExt = options.format === 'css' ? '.css' : '.js';
  const activeFile = `baked${activeExt}`;
  const fidelityPct = ((options.fidelity - 4) / (60 - 4)) * 100;
  const dialStyle = { '--fill': `${fidelityPct}%`, '--accent': 'var(--color-signal)' } as CSSProperties;
  const cssLabel = result ? formatBytes(result.cssBytes) : '0 B';
  const waapiLabel = result ? formatBytes(result.waapiBytes) : '0 B';
  const kfLabel = result ? String(result.keyframes) : '0';

  return (
    <section className="panel flex min-h-0 flex-col overflow-hidden" aria-label="Baked output">
      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <h2 className="font-display text-base font-semibold text-ink">Baked output</h2>
          <p className="mt-0.5 text-xs text-muted">Compiled from the last take. No physics runtime ships.</p>
        </div>
        <div className="text-right">
          <div
            className="font-mono text-2xl font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink"
            title={result ? `Exact compiled size: ${exactBytes(result.bytes)} (UTF-8)` : 'No output yet'}
          >
            {result ? formatBytes(result.bytes) : 'No output'}
          </div>
          <div className="mt-1.5 text-[11px] text-faint">
            {result ? (
              <>
                <span className="font-mono tabular-nums text-muted">{exactBytes(result.bytes)}</span> exact,{' '}
                <span className="font-mono tabular-nums text-muted">{result.keyframes}</span> keyframes per card
              </>
            ) : (
              'Waiting for a take'
            )}
          </div>
        </div>
      </div>

      {/* controls */}
      <div className="space-y-4 border-y border-line bg-ground p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex rounded-[var(--radius-control)] border border-line bg-surface p-0.5"
            role="group"
            aria-label="Output format"
          >
            {FORMATS.map((f) => {
              const active = options.format === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onOptionsChange({ format: f.id })}
                  aria-pressed={active}
                  className={`h-7 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                    active ? 'bg-ink text-ground' : 'text-muted hover:text-ink'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
          {recording ? (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-rec bg-rec-soft px-2.5 py-1 text-xs font-medium text-rec">
              <span className="h-1.5 w-1.5 rounded-full bg-rec motion-safe:animate-pulse" />
              Recording, bakes on settle
            </div>
          ) : (
            <div className="flex items-baseline gap-1.5 text-xs">
              <span className="text-faint">Duration</span>
              <span className="font-mono tabular-nums text-ink">
                {result ? `${Math.round(result.duration).toLocaleString('en-US')} ms` : '0 ms'}
              </span>
            </div>
          )}
        </div>

        {/* fidelity dial */}
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <label htmlFor="fidelity-dial" className="text-[13px] font-medium text-ink">
                Keyframes per card
              </label>
              <span className="text-[11px] text-faint">RDP plus collinear merge</span>
            </div>
            <span className="font-mono text-xs font-medium tabular-nums text-ink">{options.fidelity}</span>
          </div>
          <input
            id="fidelity-dial"
            type="range"
            aria-label="Keyframes per card"
            min={4}
            max={60}
            step={1}
            value={options.fidelity}
            onChange={(e) => onOptionsChange({ fidelity: Number(e.target.value) })}
            className="synth-slider mt-2.5"
            style={dialStyle}
          />
          <div className="mt-1 flex justify-between text-[11px] tabular-nums text-faint">
            <span>4 sparse</span>
            <span>12</span>
            <span>24</span>
            <span>40</span>
            <span>60 lossless</span>
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            checked={options.reducedMotion}
            onChange={(e) => onOptionsChange({ reducedMotion: e.target.checked })}
            className="peer sr-only"
          />
          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-line-strong bg-ground text-transparent transition-colors duration-150 peer-checked:border-signal peer-checked:bg-signal peer-checked:text-signal-ink peer-focus-visible:ring-2 peer-focus-visible:ring-signal peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-ground">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
          <span className="text-xs leading-snug">
            <span className="font-medium text-ink">Clamp motion for reduced-motion users</span>
            <span className="mt-0.5 block text-[11px] leading-relaxed text-faint">
              {options.format === 'css'
                ? 'Appends a valid @media (prefers-reduced-motion: reduce) block that disables motion.'
                : 'Wraps playback in a matchMedia guard and skips el.animate() when reduced motion is requested.'}
            </span>
          </span>
        </label>
      </div>

      {/* code */}
      <div className="flex min-h-0 flex-1 flex-col bg-code-bg">
        <div className="flex items-center justify-between border-b border-line px-4 py-2">
          <span className="font-mono text-xs text-muted">{activeFile}</span>
          <button
            type="button"
            onClick={copy}
            disabled={!result}
            className="btn btn-ghost btn-sm min-w-[84px]"
            title="Copy the compiled output to the clipboard"
          >
            {copied ? <IconCheck /> : <IconCopy />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {result ? (
          <div className="code-scroll max-h-[420px] min-h-[260px] overflow-auto p-4 font-mono text-xs leading-[1.7] text-ink">
            {lines.map((line, i) => (
              <div key={i} className="flex min-w-max">
                <span className="w-9 shrink-0 select-none pr-4 text-right tabular-nums text-code-comment">{i + 1}</span>
                <span className="whitespace-pre">{highlightLine(line, options.format)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex min-h-[260px] flex-col items-center justify-center px-6 py-10 text-center">
            <p className="text-sm font-medium text-ink">No take yet</p>
            <p className="mx-auto mt-1.5 max-w-[36ch] text-xs leading-relaxed text-muted">
              Drag a card and let go, or trigger an impulse. The stage records at 60 fps until it settles, then compiles
              here.
            </p>
          </div>
        )}
      </div>

      {/* footer actions */}
      <div className="flex flex-wrap items-center gap-2 border-t border-line p-4 sm:px-5">
        <button type="button" onClick={onPreview} disabled={!result} className="btn btn-primary min-w-[200px] flex-1">
          <IconPlay />
          Preview baked CSS
        </button>
        <button
          type="button"
          onClick={() => onDownload('primary')}
          disabled={!result}
          className="btn"
          title={`Download ${activeFile}`}
        >
          <IconDownload />
          Download {options.format === 'css' ? 'CSS' : 'JS'}
        </button>
        <button
          type="button"
          onClick={() => onDownload('html')}
          disabled={!result}
          className="btn"
          title="Download a standalone HTML page that needs no JavaScript"
        >
          <IconDownload />
          Download HTML
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 text-[11px] text-faint sm:px-5">
        <span>
          CSS <span className="font-mono tabular-nums text-muted">{cssLabel}</span>
        </span>
        <span>
          WAAPI <span className="font-mono tabular-nums text-muted">{waapiLabel}</span>
        </span>
        <span>
          RDP <span className="font-mono tabular-nums text-muted">{kfLabel}</span> keyframes
        </span>
      </div>
    </section>
  );
}
