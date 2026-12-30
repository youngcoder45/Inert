import { useCallback, useEffect, useRef, useState } from 'react';
import type { BakeResult, Body, RecordingData } from '../types/physics';
import { STAGE_H, STAGE_W, stepVerlet } from '../engine/verlet';
import { CardVisual, TetherLayer, VelocityLayer } from './StageParts';
import { formatBytes } from '../utils/formatBytes';

interface PreviewModalProps {
  result: BakeResult;
  recording: RecordingData;
  onClose: () => void;
}

const cloneBodies = (bodies: Body[]): Body[] => bodies.map((b) => ({ ...b }));

/* ------------------------------------------------------------------ */
/* Left pane: reference Verlet replay (rAF)                            */
/* ------------------------------------------------------------------ */

function LiveReplayPane({ recording }: { recording: RecordingData }) {
  const bodiesRef = useRef<Body[]>(cloneBodies(recording.initial));
  const [run, setRun] = useState(0);
  const [, setTick] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const bodies = cloneBodies(recording.initial);
    bodiesRef.current = bodies;
    setDone(false);
    setTick((t) => t + 1);
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let elapsed = 0;
    let calm = 0;
    const cap = recording.duration + 900;
    const tick = (now: number) => {
      const delta = Math.min(50, now - last);
      last = now;
      acc += delta;
      while (acc >= 1000 / 60) {
        acc -= 1000 / 60;
        elapsed += 1000 / 60;
        stepVerlet(bodies, recording.config, null);
        const maxSpeed = bodies.reduce((m, b) => Math.max(m, Math.hypot(b.x - b.px, b.y - b.py)), 0);
        calm = maxSpeed < 0.15 ? calm + 1 : 0;
      }
      setTick((t) => t + 1);
      const settled = elapsed >= recording.duration + 120 && calm > 16;
      if (elapsed < cap && !settled) {
        raf = requestAnimationFrame(tick);
      } else {
        setDone(true);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [recording, run]);

  const bodies = bodiesRef.current;

  return (
    <div className="panel flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className={`h-1.5 w-1.5 rounded-full ${done ? 'bg-zinc-500' : 'animate-pulse bg-rose-400'}`} />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-300">
            Live Verlet
          </span>
        </div>
        <span className="chip">rAF · {done ? 'settled' : 'simulating'}</span>
      </div>
      <div className="relative overflow-hidden bg-ink-950">
        <div className="dot-grid absolute inset-0" />
        <div className="scanline pointer-events-none absolute inset-0 opacity-50" />
        <svg viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} className="relative block w-full" style={{ aspectRatio: `${STAGE_W} / ${STAGE_H}` }}>
          <TetherLayer
            items={bodies.map((b) => ({
              id: b.id,
              ax: b.ax,
              ay: b.ay,
              x: b.x,
              y: b.y,
              color: b.color,
            }))}
          />
          <VelocityLayer
            items={bodies.map((b) => ({
              id: b.id,
              x: b.x,
              y: b.y,
              vx: b.x - b.px,
              vy: b.y - b.py,
            }))}
          />
          {bodies.map((b) => (
            <g key={b.id} transform={`translate(${b.x} ${b.y})`}>
              <g transform={`rotate(${b.angle.toFixed(2)})`} style={{ filter: 'drop-shadow(0 12px 16px rgba(0,0,0,0.5))' }}>
                <CardVisual card={b} />
              </g>
            </g>
          ))}
        </svg>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-3">
        <p className="text-[11px] leading-snug text-zinc-500">
          Reference integrator @ 60 fps — this runtime does <span className="text-zinc-300">not</span> ship.
        </p>
        <button type="button" className="btn shrink-0" onClick={() => setRun((r) => r + 1)}>
          ↻ Replay live
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Right pane: baked CSS, zero rAF / zero JS animation                 */
/* ------------------------------------------------------------------ */

function BakedPane({ result }: { result: BakeResult }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [osReduced, setOsReduced] = useState(false);

  useEffect(() => {
    setOsReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  /** Restart purely by toggling a class + forcing a style flush — no rAF, no timers. */
  const replay = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    el.classList.remove('is-playing');
    void el.offsetWidth;
    el.classList.add('is-playing');
  }, []);

  useEffect(() => {
    replay();
    return () => {
      stageRef.current?.classList.remove('is-playing');
    };
  }, [replay, result]);

  return (
    <div className="panel flex flex-col overflow-hidden ring-1 ring-acid/25">
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-acid shadow-[0_0_8px_2px_rgba(198,242,78,0.6)]" />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-acid">
            Baked CSS
          </span>
        </div>
        <span className="chip border-acid/25 text-acid">0 JS · @keyframes</span>
      </div>
      <div className="relative overflow-hidden bg-ink-950">
        <div className="dot-grid absolute inset-0" />
        <div className="scanline pointer-events-none absolute inset-0 opacity-50" />
        <div ref={stageRef} className="cp-stage relative">
          <svg
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            className="relative block w-full"
            style={{ aspectRatio: `${STAGE_W} / ${STAGE_H}` }}
            aria-label="Baked CSS animation preview"
          >
            {result.tracks.map((t) => {
              const dist = Math.hypot(t.restX, t.restY);
              return (
                <g key={`anchor-${t.id}`}>
                  {dist > 1 && (
                    <line
                      x1={t.ax}
                      y1={t.ay}
                      x2={t.ax + t.restX}
                      y2={t.ay + t.restY}
                      stroke={t.color}
                      strokeOpacity={0.2}
                      strokeWidth={1}
                      strokeDasharray="2 5"
                      vectorEffect="non-scaling-stroke"
                    />
                  )}
                  <circle cx={t.ax} cy={t.ay} r={4} fill="#0c0e13" stroke={t.color} strokeOpacity={0.5} strokeWidth={1.1} />
                  <circle cx={t.ax} cy={t.ay} r={1.3} fill={t.color} fillOpacity={0.7} />
                </g>
              );
            })}
            {result.tracks.map((t) => (
              <g key={t.id} transform={`translate(${t.ax + t.restX} ${t.ay + t.restY})`}>
                <g
                  className={`cp-card-${t.id}`}
                  style={{
                    transformBox: 'fill-box',
                    transformOrigin: 'center',
                    filter: 'drop-shadow(0 12px 16px rgba(0,0,0,0.5))',
                  }}
                >
                  <CardVisual
                    card={{ id: t.id, label: t.label, color: t.color, w: t.w, h: t.h, mass: t.mass }}
                  />
                </g>
              </g>
            ))}
          </svg>
        </div>
      </div>
      {osReduced && result.options.reducedMotion && (
        <div className="border-t border-amber/20 bg-amber/[0.07] px-4 py-2 text-[11px] leading-snug text-amber">
          Your OS requests reduced motion, so the baked clamp keeps every card parked at rest. That is the guard
          working as designed.
        </div>
      )}
      <div className="flex items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-3">
        <p className="text-[11px] leading-snug text-zinc-500">
          Pure CSS animation · <span className="text-acid">no requestAnimationFrame</span> · {formatBytes(result.bytes)}
        </p>
        <button type="button" className="btn btn-acid shrink-0" onClick={replay}>
          ↻ Replay CSS
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Modal shell                                                         */
/* ------------------------------------------------------------------ */

export default function PreviewModal({ result, recording, onClose }: PreviewModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-ink-950/88 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Preview baked CSS"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <style>{result.css}</style>
      <div className="mx-auto my-2 w-full max-w-6xl overflow-hidden rounded-2xl border border-white/10 bg-ink-900/95 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95)] sm:my-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.07] p-4 sm:p-5">
          <div>
            <div className="eyebrow flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-acid" />
              Zero-JS verification
            </div>
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-white sm:text-2xl">
              Does the baked motion feel right?
            </h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-zinc-500 sm:text-sm">
              The right stage runs the compiled <span className="text-acid">@keyframes</span> exactly as shipped —
              no physics ticker, no requestAnimationFrame. Compare it against the live Verlet take on the left.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden flex-wrap items-center gap-1.5 sm:flex">
              <span className="chip">{result.keyframes} kf / card</span>
              <span className="chip">{Math.round(result.duration)} ms</span>
              <span className="chip border-acid/25 text-acid">{formatBytes(result.cssBytes)} CSS</span>
            </div>
            <button type="button" className="btn" onClick={onClose} aria-label="Close preview">
              ✕ Close
            </button>
          </div>
        </div>

        <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-2">
          <LiveReplayPane recording={recording} />
          <BakedPane result={result} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] bg-ink-950/50 px-4 py-3 font-mono text-[10px] uppercase tracking-wider text-zinc-600 sm:px-5">
          <span>stage coordinates 760 × 560 · transforms use translate3d offsets from rest</span>
          <span className="text-zinc-500">esc to close</span>
        </div>
      </div>
    </div>
  );
}
