export type CollisionMode = 'circle' | 'aabb';
export type BakeFormat = 'css' | 'waapi';

export interface Point {
  x: number;
  y: number;
}

/** Immutable definition of a card (used by presets & snapshots). */
export interface BodySeed {
  id: string;
  label: string;
  color: string;
  w: number;
  h: number;
  /** Resting anchor, in stage coordinates. */
  ax: number;
  ay: number;
  mass: number;
  /** Radius used by Circle collision + the soft repel field. */
  radius: number;
}

/** Live Verlet body. Velocity is implicit: (x - px, y - py) per frame. */
export interface Body extends BodySeed {
  x: number;
  y: number;
  px: number;
  py: number;
  angle: number;
}

export interface SimConfig {
  /** Anchor spring tension (px/s² per px, scaled by 1/3600 per frame²). */
  stiffness: number;
  /** Downward acceleration in px/s². */
  gravity: number;
  /** Positional damping per 60fps frame (0.5 – 0.99). */
  damping: number;
  /** Collision restitution + soft neighbour repulsion (0 – 1). */
  repel: number;
  collision: CollisionMode;
  /** Per-node mass overrides keyed by body id. */
  masses: Record<string, number>;
}

export interface Preset {
  id: string;
  name: string;
  tagline: string;
  config: SimConfig;
  bodies: BodySeed[];
}

/** One recorded sample of a card, relative to its final resting pose. */
export interface SamplePoint {
  t: number; // ms from release
  x: number; // px offset from resting pose
  y: number;
  r: number; // deg tilt
}

export interface RawTrack {
  id: string;
  label: string;
  color: string;
  ax: number;
  ay: number;
  w: number;
  h: number;
  mass: number;
  /** Final resting offset from the anchor (gravity sag), px. */
  restX: number;
  restY: number;
  /** Rebasing guarantees the last sample is (0, 0, 0). */
  samples: SamplePoint[];
}

export interface RecordingData {
  tracks: RawTrack[];
  duration: number; // ms
  /** State at the instant recording started — used by the live preview. */
  initial: Body[];
  config: SimConfig;
  presetName: string;
}

export interface BakeOptions {
  /** Target keyframes per card, 4 – 60. */
  fidelity: number;
  format: BakeFormat;
  reducedMotion: boolean;
}

export interface Keyframe {
  t: number; // percent, 0 – 100
  x: number;
  y: number;
  r: number;
}

export interface BakedTrack {
  id: string;
  label: string;
  color: string;
  duration: number;
  easing: string;
  hasRotation: boolean;
  keyframes: Keyframe[];
  ax: number;
  ay: number;
  restX: number;
  restY: number;
  w: number;
  h: number;
  mass: number;
}

export interface BakeResult {
  duration: number;
  /** Largest keyframe count emitted for any single card. */
  keyframes: number;
  tracks: BakedTrack[];
  css: string;
  waapi: string;
  code: string;
  bytes: number;
  cssBytes: number;
  waapiBytes: number;
  options: BakeOptions;
}
