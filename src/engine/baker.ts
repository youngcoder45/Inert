import type {
  BakeOptions,
  BakeResult,
  BakedTrack,
  Keyframe,
  RawTrack,
  RecordingData,
  SamplePoint,
} from '../types/physics';
import { formatBytes, utf8Bytes } from '../utils/formatBytes';

/* ------------------------------------------------------------------ */
/* 1. Ramer–Douglas–Peucker on (t, x, y) trajectories                  */
/* ------------------------------------------------------------------ */

function segmentError(p: SamplePoint, a: SamplePoint, b: SamplePoint): number {
  const dt = b.t - a.t;
  if (Math.abs(dt) < 1e-9) return Math.hypot(p.x - a.x, p.y - a.y);
  const u = (p.t - a.t) / dt;
  const ex = a.x + (b.x - a.x) * u - p.x;
  const ey = a.y + (b.y - a.y) * u - p.y;
  return Math.hypot(ex, ey);
}

/** Returns the indices of the samples kept by RDP at tolerance `eps` (px). */
export function rdpIndices(samples: SamplePoint[], eps: number): number[] {
  const n = samples.length;
  if (n <= 2) return samples.map((_, i) => i);
  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;
  const stack: Array<[number, number]> = [[0, n - 1]];
  while (stack.length) {
    const [first, last] = stack.pop()!;
    let maxErr = -1;
    let index = -1;
    for (let i = first + 1; i < last; i++) {
      const err = segmentError(samples[i], samples[first], samples[last]);
      if (err > maxErr) {
        maxErr = err;
        index = i;
      }
    }
    if (index !== -1 && maxErr > eps) {
      keep[index] = 1;
      stack.push([first, index], [index, last]);
    }
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(i);
  return out;
}

/**
 * Pick keyframes for one card: binary-search the RDP tolerance so the kept
 * count lands just under `target`, always keeping 0%, extrema and 100%.
 */
export function selectKeyframes(samples: SamplePoint[], target: number): SamplePoint[] {
  const aim = Math.max(2, target);
  if (samples.length <= aim) return samples.slice();
  // A track that never leaves its start→end chord needs no extra keyframes.
  let maxDev = 0;
  for (const s of samples) {
    maxDev = Math.max(maxDev, segmentError(s, samples[0], samples[samples.length - 1]));
  }
  if (maxDev < 0.05) return [samples[0], samples[samples.length - 1]];
  let lo = 0;
  let hi = 1;
  while (rdpIndices(samples, hi).length > aim && hi < 4096) hi *= 2;
  let best: number[] = rdpIndices(samples, hi);
  for (let iter = 0; iter < 26; iter++) {
    const mid = (lo + hi) / 2;
    const kept = rdpIndices(samples, mid);
    if (kept.length > aim) lo = mid;
    else {
      hi = mid;
      best = kept;
    }
  }
  // The final tolerance is the smallest one that still fits under the dial.
  const tight = rdpIndices(samples, Math.max(0, hi * 0.999));
  if (tight.length <= aim && tight.length >= best.length) best = tight;

  // RDP counts can jump (2 → 6); graft the worst-fitting raw samples back in so
  // the dial lands on its exact target count whenever enough frames exist.
  const ceiling = Math.min(aim, samples.length);
  while (best.length < ceiling) {
    let bestGapErr = -1;
    let insertAt = -1;
    let insertIndex = -1;
    for (let k = 0; k < best.length - 1; k++) {
      const a = best[k];
      const b = best[k + 1];
      for (let i = a + 1; i < b; i++) {
        const err = segmentError(samples[i], samples[a], samples[b]);
        if (err > bestGapErr) {
          bestGapErr = err;
          insertAt = k + 1;
          insertIndex = i;
        }
      }
    }
    if (insertIndex === -1) break;
    best = [...best.slice(0, insertAt), insertIndex, ...best.slice(insertAt)];
  }
  return best.map((i) => samples[i]);
}

/* ------------------------------------------------------------------ */
/* 2. Collinear segment merging                                        */
/* ------------------------------------------------------------------ */

const FRAME_MS = 1000 / 60;

/** Drop interior keyframes whose velocity barely changes (|Δv| < threshold px/frame). */
export function mergeCollinear(points: SamplePoint[], threshold = 0.05): SamplePoint[] {
  if (points.length <= 4) return points.slice();
  const out: SamplePoint[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const a = out[out.length - 1];
    const b = points[i];
    const c = points[i + 1];
    const fa = Math.max(0.25, (b.t - a.t) / FRAME_MS);
    const fb = Math.max(0.25, (c.t - b.t) / FRAME_MS);
    const dvx = (c.x - b.x) / fb - (b.x - a.x) / fa;
    const dvy = (c.y - b.y) / fb - (b.y - a.y) / fa;
    if (Math.hypot(dvx, dvy) < threshold) continue;
    out.push(b);
  }
  out.push(points[points.length - 1]);
  return out;
}

/* ------------------------------------------------------------------ */
/* 3. cubic-bezier easing fit                                          */
/* ------------------------------------------------------------------ */

const EASING_CANDIDATES: Array<[number, number, number, number]> = [
  [0.22, 1.4, 0.36, 1],
  [0.34, 1.56, 0.64, 1],
  [0.16, 1.25, 0.3, 1],
  [0.22, 1, 0.36, 1],
  [0.16, 1, 0.3, 1],
  [0.25, 0.9, 0.3, 1],
  [0.3, 0.9, 0.35, 1],
  [0.2, 0.85, 0.3, 1],
  [0.34, 0.8, 0.64, 1],
  [0.4, 0, 0.2, 1],
  [0.33, 0.1, 0.25, 1],
  [0.45, 0.05, 0.55, 0.95],
];

function bezierAxis(s: number, p1: number, p2: number): number {
  const inv = 1 - s;
  return 3 * inv * inv * s * p1 + 3 * inv * s * s * p2 + s * s * s;
}

/** Evaluate y for a given x on a CSS cubic-bezier curve (Newton + bisection fallback). */
export function easingAt(x: number, x1: number, y1: number, x2: number, y2: number): number {
  const cx = Math.min(1, Math.max(0, x));
  let s = cx;
  for (let i = 0; i < 8; i++) {
    const err = bezierAxis(s, x1, x2) - cx;
    if (Math.abs(err) < 1e-5) break;
    const d = 3 * (1 - s) * (1 - s) * x1 + 6 * (1 - s) * s * (x2 - x1) + 3 * s * s * (1 - x2);
    if (Math.abs(d) < 1e-6) break;
    s = Math.min(1, Math.max(0, s - err / d));
  }
  return bezierAxis(s, y1, y2);
}

const fmtCubic = (c: [number, number, number, number]): string =>
  `cubic-bezier(${c.map((v) => Number(v.toFixed(2))).join(', ')})`;

/** Fit one spring-like cubic-bezier to the card's first excursion to its peak. */
export function fitCubicBezier(samples: SamplePoint[]): string {
  if (samples.length < 3) return 'cubic-bezier(0.22, 1.4, 0.36, 1)';
  const p0 = samples[0];
  // First big excursion: the sample farthest from the start. Progress toward it
  // is what a single cubic-bezier can plausibly describe.
  let peakIdx = 1;
  let peakLen = 0;
  for (let i = 1; i < samples.length; i++) {
    const dist = Math.hypot(samples[i].x - p0.x, samples[i].y - p0.y);
    if (dist > peakLen) {
      peakLen = dist;
      peakIdx = i;
    }
  }
  const peak = samples[peakIdx];
  const vx = peak.x - p0.x;
  const vy = peak.y - p0.y;
  if (peakLen < 1.5 || peakIdx < 2) return 'cubic-bezier(0.22, 1.4, 0.36, 1)';
  const ux = vx / peakLen;
  const uy = vy / peakLen;
  const tPeak = Math.max(1, peak.t - p0.t);
  const curve: Array<[number, number]> = [];
  for (let i = 0; i <= peakIdx; i++) {
    const u = (samples[i].t - p0.t) / tPeak;
    const y = ((samples[i].x - p0.x) * ux + (samples[i].y - p0.y) * uy) / peakLen;
    curve.push([u, y]);
  }
  let best = EASING_CANDIDATES[0];
  let bestErr = Infinity;
  for (const cand of EASING_CANDIDATES) {
    let err = 0;
    for (const [u, y] of curve) {
      const dy = easingAt(u, cand[0], cand[1], cand[2], cand[3]) - y;
      err += dy * dy;
    }
    if (err < bestErr) {
      bestErr = err;
      best = cand;
    }
  }
  return fmtCubic(best);
}

/* ------------------------------------------------------------------ */
/* 4. Keyframe formatting + emitters                                   */
/* ------------------------------------------------------------------ */

const num = (v: number, digits = 2): string => {
  const r = Number(v.toFixed(digits));
  return String(Object.is(r, -0) ? 0 : r);
};

const transformOf = (k: Keyframe, hasRotation: boolean): string => {
  const base = `translate3d(${num(k.x)}px, ${num(k.y)}px, 0)`;
  return hasRotation ? `${base} rotate(${num(k.r)}deg)` : base;
};

function bakeTrack(raw: RawTrack, duration: number, fidelity: number): BakedTrack {
  const rawSamples = raw.samples.length >= 2 ? raw.samples : [raw.samples[0], raw.samples[0]];
  const picked = mergeCollinear(selectKeyframes(rawSamples, fidelity), 0.05);
  const hasRotation = rawSamples.some((s) => Math.abs(s.r) >= 0.2);
  const span = Math.max(1, duration);
  const keyframes: Keyframe[] = picked.map((p, i) => ({
    t: i === 0 ? 0 : i === picked.length - 1 ? 100 : (p.t / span) * 100,
    x: p.x,
    y: p.y,
    r: hasRotation ? p.r : 0,
  }));
  return {
    id: raw.id,
    label: raw.label,
    color: raw.color,
    duration: Math.round(duration),
    easing: fitCubicBezier(picked),
    hasRotation,
    keyframes,
    ax: raw.ax,
    ay: raw.ay,
    restX: raw.restX,
    restY: raw.restY,
    w: raw.w,
    h: raw.h,
    mass: raw.mass,
  };
}

export function emitCss(
  tracks: BakedTrack[],
  duration: number,
  presetName: string,
  keyframes: number,
  reducedMotion: boolean,
): string {
  const lines: string[] = [];
  lines.push(
    `/* Inert (CSS Physics Playground), ${presetName}. ${keyframes} keyframes per card, ${Math.round(duration)} ms */`,
  );
  for (const track of tracks) {
    const name = `cp-${track.id}`;
    lines.push(`@keyframes ${name} {`);
    for (const k of track.keyframes) {
      lines.push(`  ${num(k.t, 2)}% { transform: ${transformOf(k, track.hasRotation)}; }`);
    }
    lines.push('}');
    lines.push('');
  }
  for (const track of tracks) {
    lines.push(
      `.cp-stage.is-playing .cp-card-${track.id} { animation: cp-${track.id} ${track.duration}ms ${track.easing} both; }`,
    );
  }
  if (reducedMotion) {
    lines.push('');
    lines.push('/* Respect vestibular safety: snap every card back to rest. */');
    lines.push('@media (prefers-reduced-motion: reduce) {');
    for (const track of tracks) {
      lines.push(
        `  .cp-stage.is-playing .cp-card-${track.id} { animation: none; transform: translate3d(0, 0, 0); }`,
      );
    }
    lines.push('}');
  }
  return lines.join('\n') + '\n';
}

export function emitWaapi(
  tracks: BakedTrack[],
  duration: number,
  presetName: string,
  keyframes: number,
  reducedMotion: boolean,
): string {
  const lines: string[] = [];
  lines.push(
    `// Inert (CSS Physics Playground), ${presetName}. ${keyframes} keyframes per card, ${Math.round(duration)} ms`,
  );
  lines.push('const tracks = {');
  tracks.forEach((track, ti) => {
    lines.push(`  'cp-card-${track.id}': {`);
    lines.push('    keyframes: [');
    track.keyframes.forEach((k, ki) => {
      const offset =
        ki === 0 || ki === track.keyframes.length - 1
          ? ''
          : `, offset: ${num(k.t / 100, 4)}`;
      lines.push(
        `      { transform: '${transformOf(k, track.hasRotation)}'${offset} },`,
      );
    });
    lines.push('    ],');
    lines.push(
      `    timing: { duration: ${track.duration}, easing: '${track.easing}', fill: 'both' },`,
    );
    lines.push(`  }${ti === tracks.length - 1 ? '' : ','}`);
  });
  lines.push('};');
  lines.push('');
  if (reducedMotion) {
    lines.push("const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;");
    lines.push('if (!reduced) document.querySelectorAll(\'[data-cp-card]\').forEach((el) => {');
  } else {
    lines.push("document.querySelectorAll('[data-cp-card]').forEach((el) => {");
  }
  lines.push("  const track = tracks[`cp-card-${el.dataset.cpCard}`];");
  lines.push('  if (track) el.animate(track.keyframes, track.timing);');
  lines.push('});');
  return lines.join('\n') + '\n';
}

/* ------------------------------------------------------------------ */
/* 5. Public bake entry point                                          */
/* ------------------------------------------------------------------ */

export function bake(recording: RecordingData, options: BakeOptions): BakeResult {
  const fidelity = Math.min(60, Math.max(4, Math.round(options.fidelity)));
  const duration = Math.max(1, recording.duration);
  const tracks = recording.tracks.map((raw) => bakeTrack(raw, duration, fidelity));
  const keyframes = tracks.reduce((m, t) => Math.max(m, t.keyframes.length), 0);
  const css = emitCss(tracks, duration, recording.presetName, keyframes, options.reducedMotion);
  const waapi = emitWaapi(tracks, duration, recording.presetName, keyframes, options.reducedMotion);
  const cssBytes = utf8Bytes(css);
  const waapiBytes = utf8Bytes(waapi);
  const code = options.format === 'css' ? css : waapi;
  const bytes = options.format === 'css' ? cssBytes : waapiBytes;
  return {
    duration,
    keyframes,
    tracks,
    css,
    waapi,
    code,
    bytes,
    cssBytes,
    waapiBytes,
    options: { ...options, fidelity },
  };
}

export { formatBytes };
