import type { BodySeed, Preset, SimConfig } from '../types/physics';

/** Card colours are design tokens declared in src/index.css and mirrored in the standalone export. */
export const PALETTE = [
  'var(--card-a)',
  'var(--card-b)',
  'var(--card-c)',
  'var(--card-d)',
  'var(--card-e)',
  'var(--card-f)',
  'var(--card-g)',
  'var(--card-h)',
];

export const CARD_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Circle radius derived from the smaller card edge (keeps presets overlap-free). */
const circleRadius = (w: number, h: number) => Math.round(Math.min(w, h) * 0.575);

interface SeedInput {
  id: string;
  w: number;
  h: number;
  ax: number;
  ay: number;
  mass: number;
  color: string;
}

const seed = ({ id, w, h, ax, ay, mass, color }: SeedInput): BodySeed => ({
  id,
  label: id.toUpperCase(),
  color,
  w,
  h,
  ax,
  ay,
  mass,
  radius: circleRadius(w, h),
});

const massesOf = (bodies: BodySeed[]): Record<string, number> =>
  Object.fromEntries(bodies.map((b) => [b.id, b.mass]));

function makePreset(
  id: string,
  name: string,
  tagline: string,
  bodies: BodySeed[],
  config: Omit<SimConfig, 'masses'>,
): Preset {
  return { id, name, tagline, bodies, config: { ...config, masses: massesOf(bodies) } };
}

const bentoBodies: BodySeed[] = [
  seed({ id: 'a', w: 260, h: 340, ax: 260, ay: 270, mass: 1.6, color: PALETTE[0] }),
  seed({ id: 'b', w: 220, h: 160, ax: 520, ay: 180, mass: 1.1, color: PALETTE[1] }),
  seed({ id: 'c', w: 100, h: 160, ax: 460, ay: 360, mass: 0.8, color: PALETTE[2] }),
  seed({ id: 'd', w: 100, h: 160, ax: 580, ay: 360, mass: 0.8, color: PALETTE[3] }),
];

const stackBodies: BodySeed[] = [
  seed({ id: 'a', w: 280, h: 68, ax: 380, ay: 128, mass: 1.4, color: PALETTE[0] }),
  seed({ id: 'b', w: 280, h: 68, ax: 380, ay: 216, mass: 1.1, color: PALETTE[1] }),
  seed({ id: 'c', w: 280, h: 68, ax: 380, ay: 304, mass: 0.9, color: PALETTE[2] }),
  seed({ id: 'd', w: 280, h: 68, ax: 380, ay: 392, mass: 0.9, color: PALETTE[3] }),
];

const fanAngles = [-42, -14, 14, 42];
const fanBodies: BodySeed[] = fanAngles.map((deg, i) => {
  const a = (deg * Math.PI) / 180;
  return seed({
    id: CARD_LETTERS[i].toLowerCase(),
    w: 150,
    h: 100,
    ax: Math.round(380 + 300 * Math.sin(a)),
    ay: Math.round(380 - 230 * Math.cos(a)),
    mass: [1.3, 1.0, 1.0, 1.3][i],
    color: PALETTE[i],
  });
});

const gridCoords: Array<[number, number]> = [
  [230, 210],
  [380, 210],
  [530, 210],
  [230, 370],
  [380, 370],
  [530, 370],
];
const gridBodies: BodySeed[] = gridCoords.map(([ax, ay], i) =>
  seed({
    id: CARD_LETTERS[i].toLowerCase(),
    w: 120,
    h: 96,
    ax,
    ay,
    mass: [0.8, 1.0, 0.8, 1.1, 1.3, 1.1][i],
    color: PALETTE[i],
  }),
);

export const PRESETS: Preset[] = [
  makePreset(
    'bento',
    'Bento Recoil',
    'Four cards, AABB collisions, bouncy anchors',
    bentoBodies,
    { stiffness: 130, gravity: 180, damping: 0.94, repel: 0.65, collision: 'aabb' },
  ),
  makePreset(
    'stack',
    'Magnetic Stack',
    'Four bars, circle collision, a tight damped column',
    stackBodies,
    { stiffness: 175, gravity: 70, damping: 0.94, repel: 0.78, collision: 'circle' },
  ),
  makePreset(
    'fan',
    'Card Fan',
    'Four cards, circle collision, a wide arc',
    fanBodies,
    { stiffness: 150, gravity: 220, damping: 0.944, repel: 0.6, collision: 'circle' },
  ),
  makePreset(
    'jelly',
    'Jelly Grid',
    'Six cards, AABB collisions, soft and squishy',
    gridBodies,
    { stiffness: 112, gravity: 240, damping: 0.935, repel: 0.72, collision: 'aabb' },
  ),
];

export const DEFAULT_PRESET = PRESETS[0];

export function getPreset(id: string): Preset {
  return PRESETS.find((p) => p.id === id) ?? DEFAULT_PRESET;
}

/** Pick a free anchor for a new card: maximise clearance from every existing card. */
export function findFreeAnchor(bodies: BodySeed[], w: number, h: number): { x: number; y: number } {
  let best = { x: 380, y: 280 };
  let bestScore = -Infinity;
  const padX = w / 2 + 14;
  const padY = h / 2 + 14;
  for (let x = padX + 20; x <= 760 - padX - 20; x += 36) {
    for (let y = padY + 20; y <= 560 - padY - 20; y += 36) {
      let score = Infinity;
      for (const b of bodies) {
        const dx = Math.max(0, Math.abs(x - b.ax) - (w + b.w) / 2);
        const dy = Math.max(0, Math.abs(y - b.ay) - (h + b.h) / 2);
        score = Math.min(score, Math.hypot(dx, dy) + Math.hypot(x - b.ax, y - b.ay) * 0.25);
      }
      if (score > bestScore) {
        bestScore = score;
        best = { x: Math.round(x), y: Math.round(y) };
      }
    }
  }
  return best;
}

/** Create the next seed for "+ Add Card". */
export function nextCardSeed(bodies: BodySeed[]): BodySeed {
  const used = new Set(bodies.map((b) => b.id));
  let index = 0;
  while (used.has(CARD_LETTERS[index]?.toLowerCase() ?? '')) index++;
  const id = (CARD_LETTERS[index] ?? 'x').toLowerCase();
  const w = 132;
  const h = 104;
  const { x, y } = findFreeAnchor(bodies, w, h);
  return seed({ id, w, h, ax: x, ay: y, mass: 1.0, color: PALETTE[index % PALETTE.length] });
}
