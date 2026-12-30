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
    let cls = 'text-zinc-300';
    if (format === 'css') {
      if (m[1]) cls = 'text-zinc-600 italic';
      else if (m[2]) cls = 'text-amber';
      else if (m[3]) cls = 'text-amber';
      else if (m[4]) cls = 'text-sky-300';
      else if (m[5]) cls = 'text-violet-300';
      else if (m[6]) cls = 'text-acid';
      else if (m[7]) cls = 'text-zinc-600';
    } else {
      if (m[1]) cls = 'text-zinc-600 italic';
      else if (m[2]) cls = 'text-[#f5c97a]';
      else if (m[3]) cls = 'text-violet-300';
      else if (m[4]) cls = 'text-sky-300';
      else if (m[5]) cls = 'text-acid';
      else if (m[6]) cls = 'text-zinc-600';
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
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);
const IconCheck = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M20 6 9 17l-5-5" />
  </svg>
);
const IconDownload = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 3v12m0 0 4-4m-4 4-4-4M4 19h16" />
  </svg>
);
const IconPlay = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M7 4.5v15l13-7.5-13-7.5Z" />
  </svg>
);

/* ------------------------------------------------------------------ */
/* Panel                                                               */
/* ------------------------------------------------------------------ */

const FORMATS: Array<{ id: BakeFormat; label: string; ext: string }> = [
  { id: 'css', label: 'CSS @keyframes', ext: '.css' },
  { id: 'waapi', label: 'WAAPI', ext: '.js' },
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
  const fidelityPct = ((options.fidelity - 4) / (60 - 4)) * 100;
  const dialStyle = { '--fill': `${fidelityPct}%`, '--accent': '#c6f24e' } as CSSProperties;

  return (
    <section className="panel flex min-h-0 flex-col overflow-hidden" aria-label="Baked output">
      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.06] p-4 sm:p-5">
        <div>
          <div className="eyebrow flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan" />
            Bake output
          </div>
          <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-white">Compiled motion</h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Zero-JS output · no Verlet runtime ships
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span
            className="inline-flex items-baseline gap-1.5 rounded-lg border border-acid/25 bg-acid/[0.08] px-3 py-1.5 font-mono text-lg font-bold leading-none tracking-tight text-acid"
            title={result ? `Exact compiled size: ${exactBytes(result.bytes)} (UTF-8)` : 'No output yet'}
          >
            {result ? formatBytes(result.bytes) : '— B'}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            {result ? `${exactBytes(result.bytes)} exact · ${result.keyframes} kf/card` : 'awaiting first take'}
          </span>
        </div>
      </div>

      {/* controls */}
      <div className="space-y-4 border-b border-white/[0.06] bg-ink-950/35 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-white/10 bg-ink-950/70 p-0.5" role="group" aria-label="Output format">
            {FORMATS.map((f) => {
              const active = options.format === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onOptionsChange({ format: f.id })}
                  aria-pressed={active}
                  className={`rounded-md px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition-all ${
                    active
                      ? 'bg-zinc-100 text-ink-950 shadow-sm'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {f.label}
                  <span className={`ml-1.5 ${active ? 'text-ink-950/50' : 'text-zinc-600'}`}>{f.ext}</span>
                </button>
              );
            })}
          </div>
          {recording ? (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-rose-400/25 bg-rose-500/10 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-rose-200">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
              Recording take · bakes on settle
            </div>
          ) : (
            <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              {result ? `duration ${Math.round(result.duration)} ms` : 'duration — ms'}
            </div>
          )}
        </div>

        {/* fidelity dial */}
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="eyebrow flex items-center gap-2">
              Fidelity dial
              <span className="normal-case tracking-normal text-zinc-600">RDP + collinear merge</span>
            </span>
            <span className="font-mono text-xs font-semibold tabular-nums text-acid">
              {options.fidelity} kf <span className="text-zinc-500">/ card</span>
            </span>
          </div>
          <input
            type="range"
            aria-label="Fidelity — keyframes per card"
            min={4}
            max={60}
            step={1}
            value={options.fidelity}
            onChange={(e) => onOptionsChange({ fidelity: Number(e.target.value) })}
            className="synth-slider mt-2.5"
            style={dialStyle}
          />
          <div className="tick-rail mt-1 h-1.5 rounded-full opacity-70" />
          <div className="mt-1 flex justify-between font-mono text-[9px] uppercase tracking-wider text-zinc-600">
            <span>4 · tiny</span>
            <span>12</span>
            <span>24</span>
            <span>40</span>
            <span>60 · lossless</span>
          </div>
        </div>

        <label className="group flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            checked={options.reducedMotion}
            onChange={(e) => onOptionsChange({ reducedMotion: e.target.checked })}
            className="peer sr-only"
          />
          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-white/20 bg-ink-950 text-transparent transition-colors peer-checked:border-acid peer-checked:bg-acid peer-checked:text-ink-950 peer-focus-visible:ring-2 peer-focus-visible:ring-acid/60">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
          <span className="text-xs leading-snug text-zinc-300">
            <span className="font-medium text-zinc-200">prefers-reduced-motion clamp</span>
            <span className="block text-[11px] text-zinc-500">
              {options.format === 'css'
                ? 'Appends a valid @media (prefers-reduced-motion: reduce) block that disables motion.'
                : 'Wraps playback in a matchMedia guard and skips el.animate() when reduced motion is requested.'}
            </span>
          </span>
        </label>
      </div>

      {/* code */}
      <div className="relative min-h-0 flex-1 bg-[#090b0f]">
        <div className="flex items-center justify-between border-b border-white/[0.05] bg-ink-950/60 px-4 py-2">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
            <span className="flex gap-1">
              <span className="h-2 w-2 rounded-full bg-rose-400/70" />
              <span className="h-2 w-2 rounded-full bg-amber/70" />
              <span className="h-2 w-2 rounded-full bg-acid/70" />
            </span>
            baked{activeExt}
          </div>
          <button type="button" onClick={copy} disabled={!result} className="btn btn-ghost !px-2 !py-1 !text-[10px]">
            {copied ? <IconCheck /> : <IconCopy />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {result ? (
          <div className="code-scroll max-h-[430px] min-h-[260px] overflow-auto p-3 font-mono text-[11.5px] leading-[1.65]">
            {lines.map((line, i) => (
              <div key={i} className="flex min-w-max">
                <span className="w-8 shrink-0 select-none pr-3 text-right text-zinc-700">{i + 1}</span>
                <span className="whitespace-pre text-zinc-300">{highlightLine(line, options.format)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 px-6 py-10 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] font-mono text-lg text-zinc-600">
              {'{ }'}
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-300">No take on tape yet</p>
              <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-zinc-500">
                Drag a card and let go, or hit <span className="text-zinc-300">Trigger Impulse</span>. We record
                every step at 60 fps until the stage settles, then compile it here.
              </p>
            </div>
          </div>
        )}

        {/* copy toast */}
        <div
          className={`pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-acid/30 bg-ink-900/95 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-acid shadow-xl transition-all duration-200 ${
            copied ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
          }`}
          role="status"
          aria-live="polite"
        >
          {result ? `Copied ${formatBytes(result.bytes)} to clipboard` : ''}
        </div>
      </div>

      {/* footer actions */}
      <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] bg-ink-950/40 p-4 sm:px-5">
        <button
          type="button"
          onClick={onPreview}
          disabled={!result}
          className="btn btn-acid min-w-[210px] flex-1 whitespace-nowrap !py-2.5"
        >
          <IconPlay />
          Preview baked CSS
          <span className="rounded bg-ink-950/15 px-1.5 py-0.5 text-[9px] tracking-wider">zero-JS</span>
        </button>
        <button
          type="button"
          onClick={() => onDownload('primary')}
          disabled={!result}
          className="btn"
          title={`Download baked${activeExt}`}
        >
          <IconDownload />
          baked{activeExt}
        </button>
        <button
          type="button"
          onClick={() => onDownload('html')}
          disabled={!result}
          className="btn"
          title="Download a standalone HTML page with CSS only and JavaScript disabled"
        >
          <IconDownload />
          zero-JS .html
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.05] bg-ink-950/60 px-4 py-2 font-mono text-[9px] uppercase tracking-wider text-zinc-600 sm:px-5">
        <span>css {result ? formatBytes(result.cssBytes) : '—'}</span>
        <span>waapi {result ? formatBytes(result.waapiBytes) : '—'}</span>
        <span>60 fps → rdp → {result ? result.keyframes : '—'} kf</span>
      </div>
    </section>
  );
}
