import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import type { Preset } from '../types/physics';
import { PRESETS } from '../engine/presets';
import { Link, withBase } from '../router';
import { SITE, PAGE_ENDPOINTS, PRESET_ENDPOINTS, OUTPUT_ENDPOINTS, type EndpointItem } from '../config/site';
import BackgroundField from '../components/BackgroundField';
import BrandMark from '../components/BrandMark';
import LoadingScreen from '../components/LoadingScreen';
import { applySeo } from '../utils/seo';

const IconPlay = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 4.5v15l13-7.5-13-7.5Z" />
  </svg>
);

const IconStar = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="m12 2.6 2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.45 6.19 20.5 7.3 14.04 2.6 9.45l6.5-.95L12 2.6Z" />
  </svg>
);

const STAR_BUTTON =
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] border border-line-strong bg-transparent font-medium leading-none text-ink transition-colors duration-150 hover:border-ink hover:bg-surface active:bg-ground';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const FAQ_ITEMS = [
  {
    question: 'Does Inert ship a physics runtime?',
    answer:
      'No. The studio simulates motion while you author, then compiles the take into CSS keyframes, WAAPI, or a standalone HTML file that runs with zero JavaScript.',
  },
  {
    question: 'What does the Fidelity Dial change?',
    answer:
      'It sets the keyframe budget per card, from 4 to 60. Low values merge more aggressively with Ramer-Douglas-Peucker simplification and collinear merging; high values keep more samples for fast or detailed motion.',
  },
  {
    question: 'Can I use the baked output with React?',
    answer:
      'Yes. CSS keyframes work in any stylesheet, the WAAPI tab emits element.animate() calls you can drop into a React effect, and the standalone HTML export is a complete zero-JS page.',
  },
  {
    question: 'Is the motion safe for reduced-motion users?',
    answer:
      'The baker can write a prefers-reduced-motion guard into the CSS, and the homepage and studio respect the same preference by skipping the boot animation and drawing the background field as a still frame.',
  },
];

/** The boot sequence plays on first arrival per page load, not on every client-side return. */
let introPlayed = false;

/** Warm the lazily loaded studio chunk as soon as someone shows intent to enter. */
let playgroundWarmed = false;
function warmPlayground() {
  if (playgroundWarmed) return;
  playgroundWarmed = true;
  void import('./Playground');
}

const STEPS = [
  {
    title: 'Drag the stage',
    body: 'Pull a card and let springs, gravity, and collisions settle it.',
  },
  {
    title: 'Bake the take',
    body: 'Samples at 60 Hz become cubic-bezier keyframes with RDP merging.',
  },
  {
    title: 'Ship zero JS',
    body: 'Copy CSS or WAAPI, or export a standalone page that runs without JavaScript.',
  },
];

const CSS_SAMPLE = [
  '@keyframes cp-a {',
  '  0% { transform: translate3d(0px, 0px, 0) rotate(0deg); }',
  '  24% { transform: translate3d(96.4px, -42.1px, 0) rotate(6.4deg); }',
  '  58% { transform: translate3d(-18.2px, 9.6px, 0) rotate(-1.2deg); }',
  '  100% { transform: translate3d(0px, 0px, 0) rotate(0deg); }',
  '}',
];

const WAAPI_SAMPLE = [
  "const timeline = [",
  "  { offset: 0, transform: 'translate3d(0px, 0px, 0) rotate(0deg)' },",
  "  { offset: 0.24, transform: 'translate3d(96.4px, -42.1px, 0) rotate(6.4deg)' },",
  "  { offset: 0.58, transform: 'translate3d(-18.2px, 9.6px, 0) rotate(-1.2deg)' },",
  "  { offset: 1, transform: 'translate3d(0px, 0px, 0) rotate(0deg)' },",
  "];",
  "el.animate(timeline, {",
  "  duration: 2083,",
  "  easing: 'cubic-bezier(0.45, 0.05, 0.55, 0.95)',",
  "  fill: 'both',",
  "});",
];

function sampleLineTone(line: string, format: 'css' | 'waapi'): string {
  const clean = line.trim();
  if (clean.startsWith('@keyframes')) return 'text-code-keyword';
  if (clean.startsWith('/*') || clean.startsWith('//')) return 'text-code-comment';
  if (format === 'waapi') {
    if (clean.startsWith('const')) return 'text-code-keyword';
    if (clean.startsWith('el.animate')) return 'text-code-fn';
    if (clean.includes("'")) return 'text-code-string';
    if (/^\d/.test(clean)) return 'text-code-value';
  }
  if (/^[0-9]+%/.test(clean)) return 'text-code-selector';
  if (clean.includes('transform')) return 'text-code-prop';
  if (clean.includes('translate3d') || clean.includes('rotate')) return 'text-code-value';
  return 'text-code-punct';
}

function CodeSample({ format }: { format: 'css' | 'waapi' }) {
  const lines = format === 'css' ? CSS_SAMPLE : WAAPI_SAMPLE;
  return (
    <pre className="min-w-max font-mono text-[12px] leading-7 sm:text-[13px]">
      <code>
        {lines.map((line) => (
          <span key={line} className={`block ${sampleLineTone(line, format)}`}>
            {line}
          </span>
        ))}
      </code>
    </pre>
  );
}

function PresetDiagram({ preset }: { preset: Preset }) {
  return (
    <svg viewBox="0 0 760 560" className="preset-diagram" aria-hidden="true">
      <rect x="0" y="0" width="760" height="560" rx="24" fill="var(--color-stage)" />
      {preset.bodies.map((body) => (
        <rect
          key={body.id}
          x={body.ax - body.w / 2}
          y={body.ay - body.h / 2}
          width={body.w}
          height={body.h}
          rx={Math.min(26, Math.min(body.w, body.h) * 0.18)}
          fill={body.color}
          fillOpacity="0.1"
          stroke={body.color}
          strokeOpacity="0.78"
          strokeWidth="4"
        />
      ))}
    </svg>
  );
}

function EndpointColumn({ title, items }: { title: string; items: EndpointItem[] }) {
  return (
    <div>
      <h3 className="text-xs font-medium text-faint">{title}</h3>
      <ul className="mt-3 space-y-2.5">
        {items.map((item) => {
          const content = (
            <>
              <code className="endpoint-path block text-ink transition-colors duration-150 group-hover:text-signal">
                {item.path}
              </code>
              <span className="mt-0.5 block text-xs text-faint">{item.label}</span>
            </>
          );
          return (
            <li key={item.path}>
              {item.file ? (
                <a href={withBase(item.path)} className="endpoint-link group block rounded-md">
                  {content}
                </a>
              ) : (
                <Link to={item.path} className="endpoint-link group block rounded-md">
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function HomePage() {
  const [introDone, setIntroDone] = useState<boolean>(() => introPlayed || prefersReducedMotion());
  const [sampleFormat, setSampleFormat] = useState<'css' | 'waapi'>('css');
  const finishIntro = useCallback(() => {
    introPlayed = true;
    setIntroDone(true);
  }, []);

  useEffect(() => {
    applySeo({ title: SITE.homeTitle, description: SITE.description, path: '/' });
  }, []);

  useEffect(() => {
    if (!introDone) return;
    const id = window.location.hash.slice(1);
    if (!id) return;
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 0);
  }, [introDone]);

  return (
    <div className="min-h-screen bg-ground" data-intro={introDone ? 'done' : 'pending'}>
      {!introDone && <LoadingScreen onDone={finishIntro} />}

      <section className="home-hero relative isolate flex min-h-[100svh] flex-col overflow-hidden border-b border-line bg-stage">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <BackgroundField className="hero-canvas absolute inset-0 h-full w-full" />
        <div className="hero-scrim pointer-events-none absolute inset-0" aria-hidden="true" />

        <header className="relative z-30">
          <div className="site-container flex h-20 items-center justify-between gap-4">
            <Link
              to="/"
              className="flex min-w-0 items-center gap-3 rounded-xl text-ink"
              aria-label="Inert home"
            >
              <BrandMark />
              <span className="text-[15px] font-semibold">Inert</span>
              <span className="hidden border-l border-line pl-3 text-xs text-faint md:inline">CSS Physics Playground</span>
            </Link>
            <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
              <a href="#about" className="nav-link">
                About
              </a>
              <Link to="/playground" className="nav-link">
                Playground
              </Link>
              <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className="nav-link hidden sm:inline-flex">
                GitHub
              </a>
            </nav>
          </div>
        </header>

        <div className="relative z-10 flex flex-1 items-center py-10 sm:py-12 lg:py-14">
          <div className="site-container w-full">
            <div className="max-w-[680px]">
              <h1 className="home-hero-title rise" style={{ '--rise-delay': '40ms' } as CSSProperties}>
                Squash it.
                <br />
                <span className="text-signal">Bake it.</span>
                <br />
                Ship it.
              </h1>
              <p
                className="rise mt-6 max-w-[34ch] text-lg leading-relaxed text-muted sm:text-xl"
                style={{ '--rise-delay': '140ms' } as CSSProperties}
              >
                Inert is a Verlet studio that turns bouncy motion into pure CSS.
              </p>
              <div
                className="rise mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
                style={{ '--rise-delay': '230ms' } as CSSProperties}
              >
                <Link
                  to="/playground"
                  className="btn btn-primary btn-lg w-full sm:w-auto"
                  onPointerEnter={warmPlayground}
                  onFocus={warmPlayground}
                >
                  <IconPlay />
                  Try Playground
                </Link>
                <a
                  href={SITE.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={`${STAR_BUTTON} h-12 w-full px-5 text-[15px] sm:w-auto`}
                >
                  <IconStar />
                  Star this repo
                </a>
              </div>
              <p className="rise mt-5 text-sm text-faint" style={{ '--rise-delay': '310ms' } as CSSProperties}>
                Move your pointer to stir the field.
              </p>
              <dl
                className="rise hero-facts mt-8 hidden max-w-[520px] grid-cols-3 gap-6 border-t border-line pt-5 sm:grid"
                style={{ '--rise-delay': '390ms' } as CSSProperties}
              >
                <div className="hero-fact">
                  <dt className="text-xs text-faint">Verlet sampling</dt>
                  <dd className="font-mono text-2xl font-medium tracking-[-0.03em] text-ink">60 Hz</dd>
                </div>
                <div className="hero-fact">
                  <dt className="text-xs text-faint">Keyframes per card</dt>
                  <dd className="font-mono text-2xl font-medium tracking-[-0.03em] text-ink">4 to 60</dd>
                </div>
                <div className="hero-fact">
                  <dt className="text-xs text-faint">Runtime shipped</dt>
                  <dd className="font-mono text-2xl font-medium tracking-[-0.03em] text-ink">0 B</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      <main>
        <section id="about" className="scroll-mt-6 border-b border-line bg-ground" aria-labelledby="about-heading">
          <div className="site-container grid gap-12 py-20 sm:py-24 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16 lg:py-28">
            <div className="min-w-0">
              <h2 id="about-heading" className="section-heading">
                From playful drag to production CSS.
              </h2>
              <p className="section-lede mt-5">
                Inert, formerly CSS Physics Playground, is a small authoring studio with a compact Verlet core. Tune
                the springs, record a take, and leave with declarative motion.
              </p>
              <ol className="mt-10 space-y-6">
                {STEPS.map((step, index) => (
                  <li key={step.title} className="step-row">
                    <span className="font-mono text-xs text-signal">{String(index + 1).padStart(2, '0')}</span>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-semibold text-ink">{step.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="min-w-0">
              <div className="code-card panel overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
                  <div
                    className="inline-flex rounded-[var(--radius-control)] border border-line bg-ground p-0.5"
                    role="group"
                    aria-label="Sample output format"
                  >
                    <button
                      type="button"
                      className="code-tab"
                      aria-pressed={sampleFormat === 'css'}
                      onClick={() => setSampleFormat('css')}
                    >
                      CSS keyframes
                    </button>
                    <button
                      type="button"
                      className="code-tab"
                      aria-pressed={sampleFormat === 'waapi'}
                      onClick={() => setSampleFormat('waapi')}
                    >
                      WAAPI
                    </button>
                  </div>
                  <span className="text-xs text-faint">{sampleFormat === 'css' ? 'bento.css' : 'bento.js'}</span>
                </div>
                <div className="overflow-x-auto bg-code-bg p-4 sm:p-5" tabIndex={0} role="region" aria-label="Sample baked output">
                  <CodeSample format={sampleFormat} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-4 py-3 text-xs text-faint sm:px-5">
                  <span>RDP merged keyframes with cubic-bezier easing.</span>
                  <span>Reduced-motion guard included.</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-line bg-ground" aria-labelledby="presets-heading">
          <div className="site-container py-20 sm:py-24">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-[560px]">
                <h2 id="presets-heading" className="section-heading">
                  Start from a shape.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-muted">
                  Four tuned starting points. Pick one and the studio loads it ready to drag.
                </p>
              </div>
              <Link
                to="/playground"
                className="btn shrink-0 self-start sm:self-auto"
                onPointerEnter={warmPlayground}
                onFocus={warmPlayground}
              >
                Open studio
              </Link>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PRESETS.map((preset) => (
                <Link
                  key={preset.id}
                  to={`/playground?preset=${preset.id}`}
                  className="preset-card"
                  aria-label={`Open ${preset.name} in the playground`}
                  onPointerEnter={warmPlayground}
                  onFocus={warmPlayground}
                >
                  <PresetDiagram preset={preset} />
                  <div className="mt-4 flex items-baseline justify-between gap-2 px-1">
                    <h3 className="text-[15px] font-semibold text-ink">{preset.name}</h3>
                    <span className="shrink-0 text-xs text-faint">
                      <span className="font-mono tabular-nums">{preset.bodies.length}</span> cards
                    </span>
                  </div>
                  <p className="mt-1 px-1 text-[13px] leading-relaxed text-muted">{preset.tagline}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="border-b border-line bg-ground" aria-labelledby="faq-heading">
          <div className="site-container grid gap-10 py-20 sm:py-24 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
            <div className="min-w-0">
              <h2 id="faq-heading" className="section-heading">
                Questions, answered.
              </h2>
              <p className="mt-4 max-w-[38ch] text-base leading-relaxed text-muted">
                Short answers about what ships, how fidelity works, and where the baked motion runs.
              </p>
            </div>
            <div className="min-w-0">
              {FAQ_ITEMS.map((item, index) => (
                <details key={item.question} className="faq-item" open={index === 0}>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-ground">
        <div className="site-container py-16 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.8fr)] lg:gap-16">
            <div className="min-w-0">
              <Link to="/" className="inline-flex items-center gap-3 rounded-xl text-ink" aria-label="Inert home">
                <BrandMark />
                <span className="flex flex-col">
                  <span className="text-[15px] font-semibold leading-tight">Inert</span>
                  <span className="mt-0.5 text-xs leading-tight text-faint">CSS Physics Playground</span>
                </span>
              </Link>
              <p className="mt-5 max-w-[36ch] text-sm leading-relaxed text-muted">
                Squash it. Bake it. Ship it. Inert turns bouncy drags into declarative motion with no physics runtime
                in production.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Link
                  to="/playground"
                  className="btn btn-primary btn-sm"
                  onPointerEnter={warmPlayground}
                  onFocus={warmPlayground}
                >
                  Try Playground
                </Link>
                <a
                  href={SITE.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={`${STAR_BUTTON} h-8 px-3 text-xs`}
                >
                  <IconStar />
                  Star this repo
                </a>
              </div>
            </div>

            <nav aria-label="Endpoints" className="min-w-0">
              <h2 className="text-sm font-semibold text-ink">Endpoints</h2>
              <div className="mt-5 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                <EndpointColumn title="Pages" items={PAGE_ENDPOINTS} />
                <EndpointColumn title="Preset queries" items={PRESET_ENDPOINTS} />
                <EndpointColumn title="Output and files" items={OUTPUT_ENDPOINTS} />
              </div>
            </nav>
          </div>
          <div className="mt-12 flex flex-col gap-2 border-t border-line pt-6 text-xs text-faint sm:flex-row sm:items-center sm:justify-between">
            <span>Built with React, TypeScript, and a compact Verlet core.</span>
            <span>Motion authored here. CSS shipped everywhere.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
