import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BakeOptions,
  Body,
  BodySeed,
  Preset,
  RawTrack,
  RecordingData,
  SamplePoint,
  SimConfig,
} from '../types/physics';
import { createBody, stepVerlet } from '../engine/verlet';
import { DEFAULT_PRESET, PRESETS, getPreset, nextCardSeed } from '../engine/presets';
import { bake } from '../engine/baker';
import Canvas from '../components/Canvas';
import SynthPanel, { type RosterItem } from '../components/SynthPanel';
import BakeOutput from '../components/BakeOutput';
import PreviewModal from '../components/PreviewModal';
import { buildStandaloneHtml } from '../utils/exportHtml';
import { Link } from '../router';
import { SITE } from '../config/site';

const FRAME_MS = 1000 / 60;
const MAX_RECORD_MS = 2500;
const SETTLE_SPEED = 0.15; // px/frame
const SETTLE_FRAMES = 10;
const MIN_RECORD_FRAMES = 12;
const MAX_CARDS = 8;

interface LiveFrame {
  t: number;
  poses: Record<string, { x: number; y: number; r: number }>;
}

interface LiveRecording {
  frames: LiveFrame[];
  still: number;
  meta: BodySeed[];
  initial: Body[];
  config: SimConfig;
  presetName: string;
}

/** Deterministic multi-card kick: alternating sideways pops with a little lift. */
function kickBodies(bodies: Body[], cfg: SimConfig, strength: number): void {
  bodies.forEach((b, i) => {
    const mass = Math.max(0.3, cfg.masses[b.id] ?? b.mass);
    const dir = i % 2 === 0 ? 1 : -1;
    const vx = ((6.4 + (i % 3) * 1.2) * dir * strength) / Math.sqrt(mass);
    const vy = ((-5.0 + (i % 2) * 2.4) * strength) / Math.sqrt(mass);
    b.px = b.x - vx;
    b.py = b.y - vy;
  });
}

/* ------------------------------- icons ------------------------------ */

const IconPlus = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const IconBolt = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z" />
  </svg>
);
const IconReset = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);
const IconPlay = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M7 4.5v15l13-7.5-13-7.5Z" />
  </svg>
);

/* -------------------------------- app ------------------------------- */

export default function PlaygroundPage() {
  // Deep links from the homepage footer: ?preset=<id>&format=css|waapi&fidelity=4..60.
  const query = useMemo(() => new URLSearchParams(window.location.search), []);
  const initialPreset = useMemo(() => getPreset(query.get('preset') ?? DEFAULT_PRESET.id), [query]);
  const initialConfig = useMemo<SimConfig>(
    () => ({ ...initialPreset.config, masses: { ...initialPreset.config.masses } }),
    [initialPreset],
  );
  const [presetId, setPresetId] = useState(initialPreset.id);
  const [config, setConfig] = useState<SimConfig>(initialConfig);
  const [roster, setRoster] = useState<RosterItem[]>(() =>
    initialPreset.bodies.map((b) => ({ id: b.id, label: b.label, color: b.color })),
  );
  const [, setTick] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordMs, setRecordMs] = useState(0);
  const [recordingData, setRecordingData] = useState<RecordingData | null>(null);
  const [options, setOptions] = useState<BakeOptions>(() => {
    const format = query.get('format') === 'waapi' ? 'waapi' : 'css';
    const requested = Number(query.get('fidelity'));
    const fidelity =
      Number.isFinite(requested) && requested > 0 ? Math.min(60, Math.max(4, Math.round(requested))) : 12;
    return { fidelity, format, reducedMotion: true };
  });
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    document.title = SITE.playgroundTitle;
  }, []);

  const configRef = useRef(config);
  const bodiesRef = useRef<Body[]>(initialPreset.bodies.map(createBody));
  const presetNameRef = useRef(initialPreset.name);
  const presetIdRef = useRef(initialPreset.id);
  const recRef = useRef<LiveRecording | null>(null);
  const previewOpenRef = useRef(false);
  const dragIdRef = useRef<string | null>(null);

  /* ---------------------- recording pipeline ---------------------- */

  const finishRecording = useCallback(() => {
    const rec = recRef.current;
    if (!rec) return;
    recRef.current = null;
    setIsRecording(false);
    const frames = rec.frames;
    if (frames.length < 2) return;
    const duration = frames[frames.length - 1].t;
    if (duration < 1) return;

    const tracks: RawTrack[] = rec.meta.map((m) => {
      const raw = frames.map((f) => {
        const p = f.poses[m.id] ?? { x: m.ax, y: m.ay, r: 0 };
        return { t: f.t, x: p.x - m.ax, y: p.y - m.ay, r: p.r };
      });
      const rest = raw[raw.length - 1];
      const lastIndex = raw.length - 1;
      // Rebase on the settled pose so 100% is always translate3d(0, 0, 0).
      const samples: SamplePoint[] = raw.map((s, i) =>
        i === lastIndex
          ? { t: s.t, x: 0, y: 0, r: 0 }
          : { t: s.t, x: s.x - rest.x, y: s.y - rest.y, r: s.r - rest.r },
      );
      return {
        id: m.id,
        label: m.label,
        color: m.color,
        ax: m.ax,
        ay: m.ay,
        w: m.w,
        h: m.h,
        mass: m.mass,
        restX: rest.x,
        restY: rest.y,
        samples,
      };
    });

    const data: RecordingData = {
      tracks,
      duration,
      initial: rec.initial.map((b) => ({ ...b })),
      config: { ...rec.config, masses: { ...rec.config.masses } },
      presetName: rec.presetName,
    };
    setRecordingData(data);
    setRecordMs(duration);
  }, []);

  const recordStep = useCallback(() => {
    const rec = recRef.current;
    if (!rec) return;
    const bodies = bodiesRef.current;
    const t = rec.frames.length * FRAME_MS;
    const poses: Record<string, { x: number; y: number; r: number }> = {};
    let maxSpeed = 0;
    for (const b of bodies) {
      poses[b.id] = { x: b.x, y: b.y, r: b.angle };
      maxSpeed = Math.max(maxSpeed, Math.hypot(b.x - b.px, b.y - b.py));
    }
    rec.frames.push({ t, poses });
    rec.still = maxSpeed < SETTLE_SPEED ? rec.still + 1 : 0;
    setRecordMs(t);
    const count = rec.frames.length;
    if (t >= MAX_RECORD_MS - 1e-6 || (rec.still >= SETTLE_FRAMES && count >= MIN_RECORD_FRAMES)) {
      finishRecording();
    }
  }, [finishRecording]);

  const startRecording = useCallback(() => {
    const bodies = bodiesRef.current;
    if (!bodies.length) return;
    const cfg: SimConfig = { ...configRef.current, masses: { ...configRef.current.masses } };
    const poses: Record<string, { x: number; y: number; r: number }> = {};
    for (const b of bodies) poses[b.id] = { x: b.x, y: b.y, r: b.angle };
    recRef.current = {
      frames: [{ t: 0, poses }],
      still: 0,
      meta: bodies.map((b) => ({
        id: b.id,
        label: b.label,
        color: b.color,
        w: b.w,
        h: b.h,
        ax: b.ax,
        ay: b.ay,
        mass: cfg.masses[b.id] ?? b.mass,
        radius: b.radius,
      })),
      initial: bodies.map((b) => ({ ...b })),
      config: cfg,
      presetName: presetNameRef.current,
    };
    setIsRecording(true);
    setRecordMs(0);
  }, []);

  /* --------------------------- simulation -------------------------- */

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (previewOpenRef.current) {
        last = now;
        acc = 0;
        return;
      }
      acc += Math.min(50, now - last);
      last = now;
      let steps = 0;
      while (acc >= FRAME_MS && steps < 4) {
        acc -= FRAME_MS;
        steps++;
        stepVerlet(bodiesRef.current, configRef.current, dragIdRef.current);
        if (recRef.current) recordStep();
      }
      if (acc > 100) acc = 0;
      if (steps > 0) setTick((t) => t + 1);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [recordStep]);

  // First take on load: a gentle kick so the panel opens with baked output.
  useEffect(() => {
    kickBodies(bodiesRef.current, configRef.current, 0.85);
    startRecording();
  }, [startRecording]);

  /* ---------------------------- actions ---------------------------- */

  const triggerImpulse = useCallback(
    (strength = 1) => {
      kickBodies(bodiesRef.current, configRef.current, strength);
      startRecording();
      setTick((t) => t + 1);
    },
    [startRecording],
  );

  const loadPreset = useCallback(
    (id: string) => {
      const preset: Preset = getPreset(id);
      const cfg: SimConfig = { ...preset.config, masses: { ...preset.config.masses } };
      bodiesRef.current = preset.bodies.map(createBody);
      configRef.current = cfg;
      presetNameRef.current = preset.name;
      presetIdRef.current = preset.id;
      dragIdRef.current = null;
      setPresetId(preset.id);
      setConfig(cfg);
      setRoster(preset.bodies.map((b) => ({ id: b.id, label: b.label, color: b.color })));
      setRecordingData(null);
      setRecordMs(0);
      kickBodies(bodiesRef.current, cfg, 0.85);
      startRecording();
      setTick((t) => t + 1);
    },
    [startRecording],
  );

  const handleDragStart = useCallback((id: string) => {
    dragIdRef.current = id;
    if (recRef.current) {
      // A new gesture supersedes an in-flight take.
      recRef.current = null;
      setIsRecording(false);
    }
  }, []);

  const handleDragEnd = useCallback(
    (_id: string) => {
      dragIdRef.current = null;
      startRecording();
    },
    [startRecording],
  );

  const resetStage = useCallback(() => {
    recRef.current = null;
    dragIdRef.current = null;
    setIsRecording(false);
    for (const b of bodiesRef.current) {
      b.x = b.ax;
      b.y = b.ay;
      b.px = b.ax;
      b.py = b.ay;
      b.angle = 0;
    }
    setRecordingData(null);
    setRecordMs(0);
    setTick((t) => t + 1);
  }, []);

  const updateConfig = useCallback((patch: Partial<SimConfig>) => {
    const next = { ...configRef.current, ...patch };
    configRef.current = next;
    setConfig(next);
  }, []);

  const updateMass = useCallback((id: string, mass: number) => {
    const cur = configRef.current;
    const next = { ...cur, masses: { ...cur.masses, [id]: mass } };
    configRef.current = next;
    setConfig(next);
    const body = bodiesRef.current.find((b) => b.id === id);
    if (body) body.mass = mass;
    setTick((t) => t + 1);
  }, []);

  const addCard = useCallback(() => {
    const bodies = bodiesRef.current;
    if (bodies.length >= MAX_CARDS) return;
    const seed = nextCardSeed(bodies);
    const body = createBody(seed);
    bodies.push(body);
    const cur = configRef.current;
    const next = { ...cur, masses: { ...cur.masses, [seed.id]: seed.mass } };
    configRef.current = next;
    setConfig(next);
    setRoster(bodies.map((b) => ({ id: b.id, label: b.label, color: b.color })));
    // A small left/up nudge so the freshly dropped card springs into place.
    body.px = body.x + 4.4;
    body.py = body.y + 3.6;
    startRecording();
    setTick((t) => t + 1);
  }, [startRecording]);

  const openPreview = useCallback(() => {
    if (!recordingData) return;
    if (recRef.current) {
      recRef.current = null;
      setIsRecording(false);
    }
    previewOpenRef.current = true;
    setPreviewOpen(true);
  }, [recordingData]);

  const closePreview = useCallback(() => {
    previewOpenRef.current = false;
    setPreviewOpen(false);
  }, []);

  const updateOptions = useCallback((patch: Partial<BakeOptions>) => {
    setOptions((prev) => ({ ...prev, ...patch }));
  }, []);

  // Baking is a pure function of the last recording + current bake options, so
  // scrubbing the fidelity dial live-recomputes code and byte size without
  // ever re-running the physics.
  const result = useMemo(() => (recordingData ? bake(recordingData, options) : null), [recordingData, options]);

  const handleDownload = useCallback(
    (kind: 'primary' | 'html') => {
      if (!result) return;
      let content: string;
      let filename: string;
      let mime: string;
      if (kind === 'html') {
        content = buildStandaloneHtml(result);
        filename = `css-physics-${presetIdRef.current}-zero-js.html`;
        mime = 'text/html';
      } else if (options.format === 'waapi') {
        content = result.waapi;
        filename = `css-physics-${presetIdRef.current}.js`;
        mime = 'text/javascript';
      } else {
        content = result.css;
        filename = `css-physics-${presetIdRef.current}.css`;
        mime = 'text/css';
      }
      const blob = new Blob([content], { type: `${mime};charset=utf-8` });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    [result, options.format],
  );

  /* --------------------------- derived data ------------------------ */

  const activePreset = useMemo(() => getPreset(presetId), [presetId]);
  const bodies = bodiesRef.current;

  return (
    <div className="relative min-h-screen">
      {/* top bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-ground">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-3 rounded-xl"
            aria-label="CSS Physics Playground home"
            title="Back to home"
          >
            <div className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-surface">
              <div className="dot-grid absolute inset-0 opacity-70" aria-hidden="true" />
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--color-signal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 7h16M4 17h16" strokeOpacity="0.35" />
                <circle cx="9" cy="7" r="2.4" fill="var(--color-signal)" stroke="none" />
                <circle cx="15" cy="17" r="2.4" fill="var(--color-velocity)" stroke="none" />
                <path d="M11 7h4M9 17h4" strokeOpacity="0.7" />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-[17px] font-semibold leading-tight text-ink">
                CSS Physics Playground
              </h1>
              <p className="mt-0.5 truncate text-xs text-muted">
                Author squashy. Ship declarative. The physics runtime never ships.
              </p>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex h-9 shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] border border-transparent px-2.5 text-[13px] font-medium leading-none text-muted transition-colors duration-150 hover:bg-raised hover:text-ink active:bg-ground"
              onClick={() => triggerImpulse(0.85)}
              title="Kick the stage and compile a fresh take"
            >
              <IconBolt />
              Bake
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={openPreview}
              disabled={!result}
              title="Play the compiled CSS with no physics loop"
            >
              <IconPlay />
              Preview baked CSS
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1500px] flex-col gap-4 px-4 pb-8 pt-4 sm:px-6">
        {/* preset rail */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Presets">
            <span className="mr-1 text-xs font-medium text-faint">Presets</span>
            {PRESETS.map((preset) => {
              const active = preset.id === presetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => loadPreset(preset.id)}
                  title={preset.tagline}
                  aria-pressed={active}
                  className={`inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] border px-3 text-[13px] font-medium transition-colors duration-150 active:bg-ground ${
                    active
                      ? 'border-signal bg-signal-soft text-signal'
                      : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
                  }`}
                >
                  {preset.name}
                  <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-signal' : 'text-faint'}`}>
                    {preset.bodies.length}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3 text-xs text-muted">
            <span
              className={`inline-flex h-8 items-center rounded-[var(--radius-control)] border px-3 font-medium ${
                isRecording ? 'border-rec bg-rec-soft text-rec' : 'border-line bg-surface text-muted'
              }`}
            >
              {isRecording ? 'Recording take' : 'Auto-bake armed'}
            </span>
            <span className="hidden lg:inline text-faint">Records on release and stops at settle.</span>
          </div>
        </div>

        {/* split pane */}
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            {/* stage panel */}
            <section className="panel p-3 sm:p-4" aria-label="Interactive stage">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2 px-1">
                <div>
                  <h2 className="text-[15px] font-semibold text-ink">Stage: {activePreset.name}</h2>
                  <p className="mt-0.5 text-xs text-muted">{activePreset.tagline}</p>
                </div>
                <div className="hidden items-center gap-1.5 text-[11px] text-faint sm:flex">
                  <span className="rounded-md border border-line bg-ground px-2 py-1">
                    Stiffness <span className="font-mono tabular-nums text-muted">{Math.round(config.stiffness)}</span>
                  </span>
                  <span className="rounded-md border border-line bg-ground px-2 py-1">
                    Gravity <span className="font-mono tabular-nums text-muted">{Math.round(config.gravity)}</span>
                  </span>
                  <span className="rounded-md border border-line bg-ground px-2 py-1">
                    Damping <span className="font-mono tabular-nums text-muted">{config.damping.toFixed(3)}</span>
                  </span>
                  <span className="rounded-md border border-line bg-ground px-2 py-1">
                    Repel <span className="font-mono tabular-nums text-muted">{config.repel.toFixed(2)}</span>
                  </span>
                </div>
              </div>

              <Canvas
                bodies={bodies}
                recording={isRecording}
                recordMs={recordMs}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              />

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" className="btn" onClick={addCard} disabled={bodies.length >= MAX_CARDS}>
                  <IconPlus />
                  Add card
                  <span className="text-faint">
                    <span className="font-mono tabular-nums">{bodies.length}</span>
                    <span> of </span>
                    <span className="font-mono tabular-nums">{MAX_CARDS}</span>
                  </span>
                </button>
                <button type="button" className="btn" onClick={() => triggerImpulse(1)}>
                  <IconBolt />
                  Trigger impulse
                </button>
                <button type="button" className="btn" onClick={resetStage} title="Return every card to its resting anchor">
                  <IconReset />
                  Reset
                </button>
                <div className="ml-auto hidden items-center gap-3 text-xs text-faint md:flex">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-1 w-4 rounded-sm bg-signal" aria-hidden="true" />
                    Anchor tether
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-1 w-4 rounded-sm bg-velocity" aria-hidden="true" />
                    Velocity
                  </span>
                </div>
              </div>
            </section>

            <SynthPanel config={config} roster={roster} onConfigChange={updateConfig} onMassChange={updateMass} />
          </div>

          <div className="min-w-0 xl:sticky xl:top-[76px] xl:self-start">
            <BakeOutput
              result={result}
              options={options}
              recording={isRecording}
              onOptionsChange={updateOptions}
              onPreview={openPreview}
              onDownload={handleDownload}
            />
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-1 pb-2 text-xs text-faint">
          <span>Verlet integrator at a fixed 60 Hz, with circle and AABB collisions.</span>
          <span>Exports use translate3d and cubic-bezier, with zero runtime.</span>
        </footer>
      </main>

      {previewOpen && result && recordingData && (
        <PreviewModal result={result} recording={recordingData} onClose={closePreview} />
      )}
    </div>
  );
}
