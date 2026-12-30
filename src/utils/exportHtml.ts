import type { BakeResult } from '../types/physics';
import { formatBytes } from './formatBytes';

/**
 * Standalone HTML export: the stage is 760×560 and every card animates through
 * the emitted CSS only. No <script> tag is written, so it runs with JS disabled.
 */
export function buildStandaloneHtml(result: BakeResult): string {
  const slots = result.tracks
    .map((t) => {
      const cx = (t.ax + t.restX).toFixed(1);
      const cy = (t.ay + t.restY).toFixed(1);
      return [
        `    <div class="cp-slot" style="left:${cx}px;top:${cy}px;width:${t.w}px;height:${t.h}px">`,
        `      <div class="cp-card cp-card-${t.id}" style="--card:${t.color}">`,
        `        <span class="cp-label">${t.label}</span>`,
        `        <span class="cp-meta">Mass ${t.mass.toFixed(2)}</span>`,
        `      </div>`,
        `    </div>`,
      ].join('\n');
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Inert (CSS Physics Playground): baked zero-JS export</title>
<style>
  :root {
    color-scheme: dark;
    --color-ground: oklch(16.5% 0.006 75);
    --color-stage: oklch(12.5% 0.005 75);
    --color-surface: oklch(19.5% 0.007 75);
    --color-raised: oklch(23.5% 0.008 75);
    --color-line: oklch(30% 0.008 75);
    --color-ink: oklch(94% 0.012 85);
    --color-muted: oklch(74% 0.012 85);
    --color-faint: oklch(62% 0.012 85);
    --color-dot: oklch(34% 0.008 75);
    --color-signal: oklch(80% 0.14 72);
    --color-shadow: oklch(6% 0.004 75 / 0.55);
    --card-a: oklch(82% 0.13 126);
    --card-b: oklch(78% 0.09 222);
    --card-c: oklch(82% 0.13 75);
    --card-d: oklch(73% 0.13 38);
    --card-e: oklch(75% 0.1 292);
    --card-f: oklch(79% 0.1 152);
    --card-g: oklch(75% 0.11 352);
    --card-h: oklch(84% 0.11 98);
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    background: var(--color-ground);
    color: var(--color-muted);
    font-family: "Instrument Sans", ui-sans-serif, system-ui, sans-serif;
    padding: 24px 12px;
  }
  .cp-caption { font-size: 12px; color: var(--color-faint); text-align: center; }
  .cp-caption strong { color: var(--color-signal); font-weight: 600; }
  .cp-stage {
    position: relative;
    width: 760px;
    height: 560px;
    max-width: 100%;
    flex: none;
    border-radius: 12px;
    border: 1px solid var(--color-line);
    background-color: var(--color-stage);
    background-image: radial-gradient(circle, var(--color-dot) 1px, transparent 1.4px);
    background-size: 22px 22px;
    box-shadow: 0 18px 40px -24px var(--color-shadow);
    overflow: hidden;
  }
  .cp-slot { position: absolute; transform: translate(-50%, -50%); }
  .cp-card {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 12px 14px;
    border-radius: 18px;
    border: 1.5px solid var(--card);
    background:
      linear-gradient(155deg, color-mix(in srgb, var(--card) 14%, var(--color-raised)), var(--color-surface) 62%);
    box-shadow: 0 16px 30px -18px var(--color-shadow);
    overflow: hidden;
  }
  .cp-label {
    font-family: "JetBrains Mono", ui-monospace, monospace;
    font-size: 24px;
    font-weight: 600;
    line-height: 1;
    color: var(--color-ink);
  }
  .cp-meta {
    font-family: "JetBrains Mono", ui-monospace, monospace;
    font-size: 10px;
    color: var(--card);
  }

/* Baked CSS below this line. Nothing else runs. */
${result.css}</style>
</head>
<body>
  <div class="cp-caption">
    Baked with Inert, the CSS Physics Playground. <strong>0 B JavaScript</strong>, ${Math.round(result.duration)} ms, ${result.keyframes} keyframes per card, ${formatBytes(result.cssBytes)} CSS.
  </div>
  <div class="cp-stage is-playing">
${slots}
  </div>
  <div class="cp-caption">Reload the page to replay. Disable JavaScript to verify.</div>
</body>
</html>
`;
}
