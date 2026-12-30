import { useCallback, useReducer, useRef, useState } from 'react';
import type { Body } from '../types/physics';
import { STAGE_H, STAGE_W } from '../engine/verlet';
import { CardVisual, TetherLayer, VelocityLayer } from './StageParts';

interface CanvasProps {
  bodies: Body[];
  recording: boolean;
  recordMs: number;
  onDragStart: (id: string) => void;
  onDragEnd: (id: string) => void;
}

interface DragState {
  id: string;
  pointerId: number;
  offX: number;
  offY: number;
  lastT: number;
  vx: number;
  vy: number;
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export default function Canvas({ bodies, recording, recordMs, onDragStart, onDragEnd }: CanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [, force] = useReducer((c: number) => c + 1, 0);

  const toLocal = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return { x: pt.x, y: pt.y };
  }, []);

  const handleDown = (e: React.PointerEvent<SVGGElement>, body: Body) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const svg = svgRef.current;
    if (!svg) return;
    try {
      svg.setPointerCapture(e.pointerId);
    } catch {
      /* pointer capture is best-effort */
    }
    const p = toLocal(e.clientX, e.clientY);
    dragRef.current = {
      id: body.id,
      pointerId: e.pointerId,
      offX: body.x - p.x,
      offY: body.y - p.y,
      lastT: e.timeStamp,
      vx: 0,
      vy: 0,
    };
    setDragId(body.id);
    onDragStart(body.id);
    force();
  };

  const handleMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;
    const body = bodies.find((b) => b.id === drag.id);
    if (!body) return;
    const p = toLocal(e.clientX, e.clientY);
    const nx = clamp(p.x + drag.offX, body.w / 2, STAGE_W - body.w / 2);
    const ny = clamp(p.y + drag.offY, body.h / 2, STAGE_H - body.h / 2);
    const dtMs = Math.max(4, e.timeStamp - drag.lastT);
    const frames = dtMs / (1000 / 60);
    const rawVx = (nx - body.x) / frames;
    const rawVy = (ny - body.y) / frames;
    const vx = clamp(drag.vx * 0.45 + rawVx * 0.55, -38, 38);
    const vy = clamp(drag.vy * 0.45 + rawVy * 0.55, -38, 38);
    body.x = nx;
    body.y = ny;
    // Verlet velocity is encoded by shifting the previous position: a flick on
    // release carries exactly this velocity into the simulation.
    body.px = nx - vx;
    body.py = ny - vy;
    body.angle = clamp(vx * 1.6, -9, 9);
    drag.vx = vx;
    drag.vy = vy;
    drag.lastT = e.timeStamp;
    force();
  };

  const endDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;
    const body = bodies.find((b) => b.id === drag.id);
    if (body) {
      // A held-still pointer should not fling the card on release.
      const idle = e.timeStamp - drag.lastT > 90;
      const vx = idle ? 0 : drag.vx;
      const vy = idle ? 0 : drag.vy;
      body.px = body.x - vx;
      body.py = body.y - vy;
    }
    dragRef.current = null;
    setDragId(null);
    try {
      svgRef.current?.releasePointerCapture(drag.pointerId);
    } catch {
      /* already released */
    }
    onDragEnd(drag.id);
    force();
  };

  return (
    <div className="relative overflow-hidden rounded-[10px] border border-line bg-stage">
      <div className="dot-grid pointer-events-none absolute inset-0" aria-hidden="true" />

      <svg
        ref={svgRef}
        viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
        className="relative block w-full touch-none select-none"
        style={{ aspectRatio: `${STAGE_W} / ${STAGE_H}` }}
        onPointerMove={handleMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        role="application"
        aria-label="Physics stage. Drag a card and release to record its motion."
      >
        <TetherLayer
          items={bodies.map((b) => ({
            id: b.id,
            ax: b.ax,
            ay: b.ay,
            x: b.x,
            y: b.y,
            color: b.color,
            active: dragId === b.id,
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
          <g
            key={b.id}
            transform={`translate(${b.x} ${b.y})`}
            style={{ cursor: dragId === b.id ? 'grabbing' : 'grab' }}
            onPointerDown={(e) => handleDown(e, b)}
          >
            <g
              transform={`rotate(${b.angle.toFixed(2)})`}
              style={{ filter: 'drop-shadow(0 10px 14px var(--color-shadow))' }}
            >
              <CardVisual
                card={{ id: b.id, label: b.label, color: b.color, w: b.w, h: b.h, mass: b.mass }}
                active={dragId === b.id}
              />
            </g>
          </g>
        ))}
      </svg>

      {/* Stage status sits over the grid, never over a card. */}
      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
        {recording ? (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-rec bg-rec-soft px-2.5 py-1 text-xs font-medium text-rec">
            <span className="h-1.5 w-1.5 rounded-full bg-rec motion-safe:animate-pulse" />
            Recording <span className="font-mono tabular-nums">{(recordMs / 1000).toFixed(2)}</span> s
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-stage px-2.5 py-1 text-xs font-medium text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-signal" />
            Live at 60 Hz
          </span>
        )}
        {dragId && (
          <span className="rounded-md border border-signal bg-signal-soft px-2.5 py-1 text-xs font-medium text-signal">
            Release to bake
          </span>
        )}
      </div>
      <div className="pointer-events-none absolute right-3 top-3 font-mono text-[11px] tabular-nums text-faint">
        {STAGE_W} × {STAGE_H}
      </div>
      <div
        className={`pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-line bg-stage px-3 py-1 text-xs text-muted transition-opacity duration-200 ${
          dragId || recording ? 'opacity-0' : 'opacity-100'
        }`}
      >
        Drag a card, then release to record and bake
      </div>
    </div>
  );
}
