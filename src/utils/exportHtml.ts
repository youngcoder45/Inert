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
        `        <span class="cp-meta">CARD ${t.label}</span>`,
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
<title>CSS Physics Playground — baked zero-JS export</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    background: radial-gradient(900px 500px at 50% 0%, #12151d, #08090c 70%);
    color: #a1a1aa;
    font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    padding: 24px 12px;
  }
  .cp-caption { font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: #71717a; text-align: center; }
  .cp-caption strong { color: #c6f24e; font-weight: 600; }
  .cp-stage {
    position: relative;
    width: 760px;
    height: 560px;
    max-width: 100%;
    flex: none;
    border-radius: 20px;
    border: 1px solid rgba(255, 255, 255, .08);
    background-color: #0b0d12;
    background-image:
      radial-gradient(circle, rgba(255, 255, 255, .13) 1px, transparent 1.3px),
      radial-gradient(ellipse at 50% 42%, rgba(255, 255, 255, .05), transparent 68%);
    background-size: 22px 22px, 100% 100%;
    box-shadow: 0 30px 80px -30px rgba(0, 0, 0, .95), inset 0 0 90px 24px rgba(8, 9, 12, .85);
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
      linear-gradient(155deg, color-mix(in srgb, var(--card) 16%, #11141b), #0f1218 62%);
    box-shadow: 0 16px 30px -14px rgba(0, 0, 0, .9), inset 0 1px 0 rgba(255, 255, 255, .1);
    overflow: hidden;
  }
  .cp-label { font-size: 24px; font-weight: 700; line-height: 1; color: #f4f4f5; }
  .cp-meta { font-size: 9px; letter-spacing: .16em; color: var(--card); opacity: .9; }

/* ---- Baked CSS below this line. Nothing else runs. ---- */
${result.css}</style>
</head>
<body>
  <div class="cp-caption">
    Baked with CSS Physics Playground · <strong>0 B JavaScript</strong> · ${Math.round(result.duration)} ms · ${result.keyframes} keyframes/card · ${formatBytes(result.cssBytes)} CSS
  </div>
  <div class="cp-stage is-playing">
${slots}
  </div>
  <div class="cp-caption">Reload the page to replay · disable JavaScript to verify</div>
</body>
</html>
`;
}
