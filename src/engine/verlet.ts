import type { Body, BodySeed, SimConfig } from '../types/physics';

export const STAGE_W = 760;
export const STAGE_H = 560;
export const FIXED_DT = 1 / 60;
const MAX_V = 46; // px/frame stability ceiling
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export function createBody(seed: BodySeed): Body {
  return { ...seed, x: seed.ax, y: seed.ay, px: seed.ax, py: seed.ay, angle: 0 };
}

/** Hard collision + restitution impulse along the contact normal. */
function collide(a: Body, b: Body, cfg: SimConfig, pinA: boolean, pinB: boolean): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let nx = 0;
  let ny = 0;
  let pen = 0;
  if (cfg.collision === 'circle') {
    const d = Math.hypot(dx, dy) || 1e-4;
    pen = a.radius + b.radius - d;
    if (pen <= 0) return;
    nx = dx / d;
    ny = dy / d;
  } else {
    const ox = (a.w + b.w) / 2 - Math.abs(dx);
    const oy = (a.h + b.h) / 2 - Math.abs(dy);
    if (ox <= 0 || oy <= 0) return;
    if (ox < oy) { pen = ox; nx = dx < 0 ? -1 : 1; } else { pen = oy; ny = dy < 0 ? -1 : 1; }
  }
  const ia = pinA ? 0 : 1 / a.mass;
  const ib = pinB ? 0 : 1 / b.mass;
  const isum = ia + ib;
  if (!isum) return;
  const corr = (pen * 0.92) / isum; // split apart by inverse mass
  a.x -= nx * corr * ia; a.y -= ny * corr * ia;
  b.x += nx * corr * ib; b.y += ny * corr * ib;
  // Verlet bounce: shift previous positions to reflect the closing velocity.
  const vn = (b.x - b.px - a.x + a.px) * nx + (b.y - b.py - a.y + a.py) * ny;
  if (vn < 0) {
    const j = (-(1 + cfg.repel * 0.85) * vn) / isum;
    a.px -= nx * j * ia; a.py -= ny * j * ia;
    b.px += nx * j * ib; b.py += ny * j * ib;
  }
}

/** Advance the Verlet integrator by one fixed step (60 Hz by default). */
export function stepVerlet(bodies: Body[], cfg: SimConfig, dragId: string | null = null, dt = FIXED_DT): void {
  const f = dt / FIXED_DT;
  const f2 = f * f;
  const damp = Math.pow(clamp(cfg.damping, 0.5, 0.999), f);
  const k = (clamp(cfg.stiffness, 0, 600) * f2) / 3600; // spring accel per px
  const g = (clamp(cfg.gravity, -2400, 2400) * f2) / 3600;

  for (const b of bodies) {
    if (b.id === dragId) {
      // Kinematic drag: recent pointer velocity fades instead of snapping to zero.
      b.px = b.x - clamp((b.x - b.px) * 0.72, -38, 38);
      b.py = b.y - clamp((b.y - b.py) * 0.72, -38, 38);
      continue;
    }
    const m = clamp(cfg.masses[b.id] ?? b.mass, 0.2, 8);
    let vx = (b.x - b.px) * damp;
    let vy = (b.y - b.py) * damp;
    let ax = (-k * (b.x - b.ax)) / m;
    let ay = (-k * (b.y - b.ay)) / m + g;
    // Soft radial repel: neighbours start recoiling before hard contact.
    for (const o of bodies) {
      if (o === b) continue;
      const dx = b.x - o.x;
      const dy = b.y - o.y;
      const d = Math.hypot(dx, dy) || 1e-3;
      const gap =
        cfg.collision === 'circle'
          ? Math.max(0, d - b.radius - o.radius)
          : Math.hypot(
              Math.max(0, Math.abs(dx) - (b.w + o.w) / 2),
              Math.max(0, Math.abs(dy) - (b.h + o.h) / 2),
            );
      if (gap < 32) {
        const push = (cfg.repel * 0.12 * (1 - gap / 32) * f2) / m;
        ax += (dx / d) * push;
        ay += (dy / d) * push;
      }
    }
    vx += ax;
    vy += ay;
    // Stability clamp: bound velocity and reject NaN / Infinity outright.
    const speed = Math.hypot(vx, vy);
    if (!Number.isFinite(speed)) { vx = 0; vy = 0; }
    else if (speed > MAX_V) { vx = (vx / speed) * MAX_V; vy = (vy / speed) * MAX_V; }
    b.px = b.x; b.py = b.y; b.x += vx; b.y += vy;
  }

  // Two relaxation passes keep stacked cards from sinking into each other.
  for (let pass = 0; pass < 2; pass++)
    for (let i = 0; i < bodies.length; i++)
      for (let j = i + 1; j < bodies.length; j++)
        collide(bodies[i], bodies[j], cfg, bodies[i].id === dragId, bodies[j].id === dragId);

  for (const b of bodies) {
    if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) {
      b.x = b.ax; b.y = b.ay; b.px = b.ax; b.py = b.ay; b.angle = 0;
      continue;
    }
    // Stage walls: keep cards on canvas and kill outward velocity.
    const x = clamp(b.x, b.w / 2, STAGE_W - b.w / 2);
    const y = clamp(b.y, b.h / 2, STAGE_H - b.h / 2);
    if (x !== b.x) { b.x = x; b.px = x; }
    if (y !== b.y) { b.y = y; b.py = y; }
    if (b.id !== dragId) {
      const vx = clamp(b.x - b.px, -MAX_V, MAX_V);
      b.px = b.x - vx;
      b.angle = clamp(vx * 1.5, -8, 8);
    }
  }
}
