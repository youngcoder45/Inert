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
const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US');

const IconClose = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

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
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h3 className="text-[13px] font-medium text-ink">Live replay</h3>
        <span className="text-[11px] text-faint">{done ? 'Settled' : 'Simulating with rAF'}</span>
      </div>
      <div className="relative overflow-hidden bg-stage">
        <div className="dot-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <svg
          viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
          className="relative block w-full"
          style={{ aspectRatio: `${STAGE_W} / ${STAGE_H}` }}
          role="img"
          aria-label="Live Verlet replay of the recorded take"
        >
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
              <g
                transform={`rotate(${b.angle.toFixed(2)})`}
                style={{ filter: 'drop-shadow(0 10px 14px var(--color-shadow))' }}
              >
                <CardVisual card={b} />
              </g>
            </g>
          ))}
        </svg>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
        <p className="text-xs leading-snug text-muted">Reference integrator at 60 fps. This runtime does not ship.</p>
        <button type="button" className="btn btn-sm shrink-0" onClick={() => setRun((r) => r + 1)}>
          Replay live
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
    <div className="flex flex-col border-t border-line lg:border-l lg:border-t-0">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h3 className="text-[13px] font-medium text-ink">Baked CSS</h3>
        <span className="text-[11px] text-faint">0 JS, CSS keyframes only</span>
      </div>
      <div className="relative overflow-hidden bg-stage">
        <div className="dot-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div ref={stageRef} className="cp-stage relative">
          <svg
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            className="relative block w-full"
            style={{ aspectRatio: `${STAGE_W} / ${STAGE_H}` }}
            role="img"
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
                      strokeOpacity={0.22}
                      strokeWidth={1}
                      strokeDasharray="2 5"
                      vectorEffect="non-scaling-stroke"
                    />
                  )}
                  <circle cx={t.ax} cy={t.ay} r={4.5} fill="var(--color-stage)" stroke={t.color} strokeOpacity={0.55} strokeWidth={1.2} />
                  <circle cx={t.ax} cy={t.ay} r={1.5} fill={t.color} fillOpacity={0.7} />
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
                    filter: 'drop-shadow(0 10px 14px var(--color-shadow))',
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
        <div className="border-t border-line bg-signal-soft px-4 py-2.5 text-xs leading-relaxed text-signal">
          Your system requests reduced motion, so the baked clamp keeps every card parked at rest. That is the guard
          working as designed.
        </div>
      )}
      <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
        <p className="text-xs leading-snug text-muted">
          Pure CSS animation with no requestAnimationFrame ({formatBytes(result.bytes)}).
        </p>
        <button type="button" className="btn btn-primary btn-sm shrink-0" onClick={replay}>
          Replay CSS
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
      className="fixed inset-0 z-50 overflow-y-auto bg-scrim p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Preview baked CSS"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <style>{result.css}</style>
      <div className="mx-auto my-2 w-full max-w-6xl overflow-hidden rounded-[var(--radius-panel)] border border-line bg-surface shadow-[var(--shadow-stage)] sm:my-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line p-4 sm:p-5">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-ink sm:text-xl">Preview baked CSS</h2>
            <p className="mt-1 max-w-[62ch] text-[13px] leading-relaxed text-muted">
              The right stage runs the compiled <code className="font-mono text-xs text-ink">@keyframes</code> with no
              physics ticker and no requestAnimationFrame. Compare it with the live Verlet replay on the left.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden items-center gap-4 text-[11px] text-faint sm:flex">
              <span>
                <span className="font-mono tabular-nums text-muted">{result.keyframes}</span> keyframes per card
              </span>
              <span>
                <span className="font-mono tabular-nums text-muted">{fmtInt(result.duration)}</span> ms
              </span>
              <span>
                <span className="font-mono tabular-nums text-muted">{formatBytes(result.cssBytes)}</span> CSS
              </span>
            </div>
            <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close preview">
              <IconClose />
              Close
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-2">
          <LiveReplayPane recording={recording} />
          <BakedPane result={result} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-4 py-3 text-[11px] text-faint sm:px-5">
          <span>Stage coordinates are 760 by 560. Transforms are translate3d offsets from the resting pose.</span>
          <span>Esc closes</span>
        </div>
      </div>
    </div>
  );
}
