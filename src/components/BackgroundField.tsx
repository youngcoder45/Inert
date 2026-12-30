import { useEffect, useRef } from 'react';

interface BackgroundFieldProps {
  className?: string;
}

interface Palette {
  signal: string;
  velocity: string;
  ink: string;
  tether: string;
  mono: string;
  cards: string[];
}

interface FieldNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hx: number;
  hy: number;
  phase: number;
  size: number;
  color: string;
}

interface FieldCard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hx: number;
  hy: number;
  w: number;
  h: number;
  angle: number;
  va: number;
  ha: number;
  phase: number;
  color: string;
  label: string;
}

interface Pulse {
  x: number;
  y: number;
  life: number;
  color: string;
}

interface CardBlueprint {
  label: string;
  w: number;
  h: number;
  x: number;
  y: number;
  angle: number;
}

const CARD_BLUEPRINTS: CardBlueprint[] = [
  { label: 'A', w: 152, h: 104, x: 0.72, y: 0.31, angle: -7 },
  { label: 'B', w: 118, h: 82, x: 0.86, y: 0.57, angle: 6 },
  { label: 'C', w: 84, h: 118, x: 0.63, y: 0.67, angle: 4 },
  { label: 'D', w: 108, h: 72, x: 0.56, y: 0.21, angle: -4 },
  { label: 'E', w: 96, h: 96, x: 0.79, y: 0.81, angle: -9 },
  { label: 'F', w: 126, h: 78, x: 0.92, y: 0.29, angle: 10 },
  { label: 'G', w: 88, h: 64, x: 0.66, y: 0.13, angle: 3 },
];

const TAU = Math.PI * 2;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function readPalette(): Palette {
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string) => styles.getPropertyValue(name).trim();
  const signal = read('--color-signal');
  const letters = 'abcdefgh';
  return {
    signal,
    velocity: read('--color-velocity'),
    ink: read('--color-ink'),
    tether: read('--color-tether'),
    mono: read('--font-mono'),
    cards: Array.from({ length: CARD_BLUEPRINTS.length }, (_, i) => read(`--card-${letters[i]}`) || signal),
  };
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Interactive hero field: spring tethers, drifting cards, constellation links
 * and pointer shockwaves. Pauses offscreen and draws a single static frame when
 * reduced motion is requested.
 */
export default function BackgroundField({ className = '' }: BackgroundFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = readPalette();
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const nodes: FieldNode[] = [];
    const cards: FieldCard[] = [];
    const pulses: Pulse[] = [];
    const pointer = { x: -9999, y: -9999, active: false };

    let width = 1;
    let height = 1;
    let dpr = 1;
    let linkDist = 160;
    let elapsed = 0;
    let last = 0;
    let raf = 0;
    let running = false;
    let reduced = media.matches;
    let inView = true;
    let pageVisible = document.visibilityState !== 'hidden';

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      linkDist = clamp(width * 0.16, 108, 190);

      const random = mulberry32(20261230);
      nodes.length = 0;
      cards.length = 0;

      const cols = clamp(Math.round(width / 180), 4, 8);
      const rows = clamp(Math.round(height / 170), 4, 7);
      const padX = width * 0.04;
      const padY = height * 0.08;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const jitterX = (random() - 0.5) * (width / cols) * 0.55;
          const jitterY = (random() - 0.5) * (height / rows) * 0.55;
          const x = padX + (col / (cols - 1)) * (width - padX * 2) + jitterX;
          const y = padY + (row / (rows - 1)) * (height - padY * 2) + jitterY;
          const pick = random();
          nodes.push({
            x,
            y,
            vx: 0,
            vy: 0,
            hx: x,
            hy: y,
            phase: random() * TAU,
            size: 1.2 + random() * 1.7,
            color: pick > 0.72 ? palette.signal : pick > 0.48 ? palette.velocity : palette.tether,
          });
        }
      }

      const scale = width < 640 ? 0.58 : width < 1024 ? 0.8 : 1;
      CARD_BLUEPRINTS.forEach((blueprint, index) => {
        const cardW = blueprint.w * scale;
        const cardH = blueprint.h * scale;
        const hx = clamp(blueprint.x * width, cardW / 2 + 16, Math.max(cardW / 2 + 16, width - cardW / 2 - 16));
        const hy = clamp(blueprint.y * height, cardH / 2 + 24, Math.max(cardH / 2 + 24, height - cardH / 2 - 16));
        const angle = (blueprint.angle * Math.PI) / 180;
        cards.push({
          x: hx,
          y: hy,
          vx: 0,
          vy: 0,
          hx,
          hy,
          w: cardW,
          h: cardH,
          angle,
          va: 0,
          ha: angle,
          phase: index * 1.7 + 0.4,
          color: palette.cards[index % palette.cards.length],
          label: blueprint.label,
        });
      });
    };

    const step = (dt: number) => {
      const time = elapsed;

      for (const node of nodes) {
        node.vx += (node.hx - node.x) * 0.006 * dt;
        node.vy += (node.hy - node.y) * 0.005 * dt;
        node.vx += Math.sin(time * 0.0006 + node.phase) * 0.018 * dt;
        node.vy += Math.cos(time * 0.0005 + node.phase * 1.4) * 0.014 * dt;

        if (pointer.active) {
          const dx = node.x - pointer.x;
          const dy = node.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          const radius = 220;
          if (dist < radius && dist > 0.01) {
            const force = (1 - dist / radius) * 2.6 * dt;
            node.vx += (dx / dist) * force;
            node.vy += (dy / dist) * force;
          }
        }

        node.vx *= 0.92;
        node.vy *= 0.92;
        const speed = Math.hypot(node.vx, node.vy);
        if (speed > 18) {
          node.vx = (node.vx / speed) * 18;
          node.vy = (node.vy / speed) * 18;
        }
        node.x += node.vx * dt;
        node.y += node.vy * dt;
      }

      for (const card of cards) {
        card.vx += (card.hx - card.x) * 0.0026 * dt;
        card.vy += (card.hy - card.y) * 0.0026 * dt;
        card.vx += Math.sin(time * 0.0005 + card.phase) * 0.022 * dt;
        card.vy += Math.cos(time * 0.00045 + card.phase * 1.3) * 0.018 * dt;
        card.va += Math.sin(time * 0.0007 + card.phase) * 0.0009 * dt + (card.ha - card.angle) * 0.008 * dt;

        if (pointer.active) {
          const dx = card.x - pointer.x;
          const dy = card.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          const radius = 280;
          if (dist < radius && dist > 0.01) {
            const pull = 1 - dist / radius;
            const force = pull * 5.2 * dt;
            card.vx += (dx / dist) * force;
            card.vy += (dy / dist) * force;
            card.va += (dx >= 0 ? 1 : -1) * pull * 0.032 * dt;
          }
        }

        card.vx *= 0.95;
        card.vy *= 0.95;
        card.va *= 0.94;
        const speed = Math.hypot(card.vx, card.vy);
        if (speed > 22) {
          card.vx = (card.vx / speed) * 22;
          card.vy = (card.vy / speed) * 22;
        }
        card.x += card.vx * dt;
        card.y += card.vy * dt;
        card.angle += card.va * dt;
      }

      for (let i = pulses.length - 1; i >= 0; i--) {
        pulses[i].life -= 0.018 * dt;
        if (pulses[i].life <= 0) pulses.splice(i, 1);
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 1;

      // Constellation web.
      ctx.strokeStyle = palette.tether;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[j].x - nodes[i].x;
          const dy = nodes[j].y - nodes[i].y;
          if (dx * dx + dy * dy < linkDist * linkDist) {
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
          }
        }
      }
      ctx.stroke();

      // Pointer web.
      if (pointer.active) {
        ctx.strokeStyle = palette.velocity;
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        for (const node of nodes) {
          const dx = node.x - pointer.x;
          const dy = node.y - pointer.y;
          if (dx * dx + dy * dy < 180 * 180) {
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(node.x, node.y);
          }
        }
        ctx.stroke();
      }

      // Anchor tethers and anchor pins.
      for (const card of cards) {
        const dist = Math.hypot(card.x - card.hx, card.y - card.hy);
        if (dist > 6) {
          ctx.save();
          ctx.strokeStyle = card.color;
          ctx.globalAlpha = 0.42;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 6]);
          ctx.lineDashOffset = -(elapsed * 0.02);
          ctx.beginPath();
          ctx.moveTo(card.hx, card.hy);
          ctx.lineTo(card.x, card.y);
          ctx.stroke();
          ctx.restore();
        }
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = card.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(card.hx, card.hy, 3.6, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = card.color;
        ctx.beginPath();
        ctx.arc(card.hx, card.hy, 1.4, 0, TAU);
        ctx.fill();
      }

      // Velocity trails for moving cards.
      for (const card of cards) {
        const speed = Math.hypot(card.vx, card.vy);
        if (speed < 0.9) continue;
        const ux = card.vx / speed;
        const uy = card.vy / speed;
        const start = Math.min(card.w, card.h) * 0.5 + 7;
        const sx = card.x + ux * start;
        const sy = card.y + uy * start;
        const len = Math.min(54, speed * 7);
        const ex = sx + ux * len;
        const ey = sy + uy * len;
        const px = -uy * 3.8;
        const py = ux * 3.8;
        ctx.globalAlpha = Math.min(0.75, 0.2 + speed * 0.08);
        ctx.strokeStyle = palette.velocity;
        ctx.fillStyle = palette.velocity;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ex + ux * 7, ey + uy * 7);
        ctx.lineTo(ex + px, ey + py);
        ctx.lineTo(ex - px, ey - py);
        ctx.closePath();
        ctx.fill();
      }

      // Nodes.
      for (const node of nodes) {
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = node.color;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.size, 0, TAU);
        ctx.fill();
      }

      // Cards.
      ctx.textBaseline = 'top';
      for (const card of cards) {
        const near = pointer.active
          ? clamp(1 - Math.hypot(card.x - pointer.x, card.y - pointer.y) / 280, 0, 1)
          : 0;
        ctx.save();
        ctx.translate(card.x, card.y);
        ctx.rotate(card.angle);
        const radius = Math.min(16, Math.min(card.w, card.h) * 0.17);
        ctx.globalAlpha = 0.06 + near * 0.05;
        ctx.fillStyle = card.color;
        roundedRect(ctx, -card.w / 2, -card.h / 2, card.w, card.h, radius);
        ctx.fill();
        ctx.globalAlpha = 0.55 + near * 0.35;
        ctx.strokeStyle = card.color;
        ctx.lineWidth = 1.25 + near * 0.5;
        roundedRect(ctx, -card.w / 2, -card.h / 2, card.w, card.h, radius);
        ctx.stroke();

        const labelSize = Math.max(11, Math.min(18, card.h * 0.2));
        ctx.font = `600 ${labelSize}px ${palette.mono}`;
        ctx.globalAlpha = 0.48;
        ctx.fillStyle = palette.ink;
        ctx.fillText(card.label, -card.w / 2 + 12, -card.h / 2 + 10);
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = card.color;
        ctx.fillRect(-card.w / 2 + 12, card.h / 2 - 16, Math.min(28, card.w * 0.3), 2);
        ctx.restore();
      }

      // Shockwave pulses.
      for (const pulse of pulses) {
        const progress = 1 - pulse.life;
        const radius = 12 + progress * 160;
        ctx.globalAlpha = Math.max(0, pulse.life) * 0.5;
        ctx.strokeStyle = pulse.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, radius, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = Math.max(0, pulse.life) * 0.22;
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, radius * 0.62, 0, TAU);
        ctx.stroke();
      }

      // Pointer halo.
      if (pointer.active) {
        const wobble = 1 + Math.sin(elapsed * 0.006) * 0.06;
        ctx.save();
        ctx.globalAlpha = 0.65;
        ctx.strokeStyle = palette.signal;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 5]);
        ctx.lineDashOffset = -(elapsed * 0.02);
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 28 * wobble, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = palette.signal;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 2.6, 0, TAU);
        ctx.fill();
        ctx.restore();
      }

      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      if (!running) return;
      const delta = Math.max(0, Math.min(48, now - last));
      last = now;
      const dt = Math.max(0.2, Math.min(2.4, delta / (1000 / 60)));
      elapsed += delta;
      step(dt);
      draw();
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || reduced || !inView || !pageVisible) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      pointer.x = x;
      pointer.y = y;
      pointer.active = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !pointer.active || reduced) return;
      const color = pulses.length % 2 === 0 ? palette.signal : palette.velocity;
      pulses.push({ x: pointer.x, y: pointer.y, life: 1, color });
      if (pulses.length > 6) pulses.shift();
      if (!running) start();
    };

    const onReducedChange = () => {
      reduced = media.matches;
      if (reduced) {
        stop();
        elapsed = 0;
        draw();
      } else {
        start();
      }
    };

    const onVisibility = () => {
      pageVisible = document.visibilityState !== 'hidden';
      if (pageVisible) start();
      else stop();
    };

    const observer = new ResizeObserver(() => {
      resize();
      if (reduced) draw();
    });
    observer.observe(canvas);

    const inViewObserver = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) start();
        else stop();
      },
      { threshold: 0.02 },
    );
    inViewObserver.observe(canvas);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    media.addEventListener('change', onReducedChange);

    resize();
    elapsed = 0;
    if (reduced) draw();
    else start();

    return () => {
      stop();
      observer.disconnect();
      inViewObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      media.removeEventListener('change', onReducedChange);
    };
  }, []);

  return <canvas ref={canvasRef} className={`pointer-events-none ${className}`} aria-hidden="true" />;
}
