export interface CardView {
  id: string;
  label: string;
  color: string;
  w: number;
  h: number;
  mass: number;
}

interface CardVisualProps {
  card: CardView;
  active?: boolean;
}

const MONO = 'var(--font-mono)';

/** Inner artwork of a card, centred on (0, 0). Reused by live + baked stages. */
export function CardVisual({ card, active = false }: CardVisualProps) {
  const { label, color, w, h, mass } = card;
  const short = Math.min(w, h);
  const fs = Math.min(32, Math.max(16, short * 0.18));
  const small = Math.min(11.5, Math.max(9.5, short * 0.052));
  const inset = Math.min(18, short * 0.095);
  const compact = h < 96;
  const rx = Math.min(18, short * 0.13);
  const left = -w / 2 + inset;
  const top = -h / 2 + inset;

  return (
    <g>
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={rx}
        fill={active ? 'var(--color-raised)' : 'var(--color-stage)'}
        stroke={color}
        strokeOpacity={active ? 1 : 0.55}
        strokeWidth={active ? 2 : 1.25}
      />
      <rect
        x={-w / 2 + 2}
        y={-h / 2 + 2}
        width={w - 4}
        height={h - 4}
        rx={Math.max(2, rx - 2)}
        fill={color}
        opacity={active ? 0.14 : 0.07}
      />

      {/* Card letter and its mass readout, both in the mono face. */}
      <text
        x={left}
        y={top + fs * 0.86}
        fill="var(--color-ink)"
        style={{ fontFamily: MONO }}
        fontSize={fs}
        fontWeight={600}
        letterSpacing={-1}
      >
        {label}
      </text>
      <text
        x={left}
        y={compact ? h / 2 - inset + small * 0.5 : h / 2 - inset}
        fill={color}
        style={{ fontFamily: MONO }}
        fontSize={small}
        fontWeight={500}
      >
        mass {mass.toFixed(2)}
      </text>
    </g>
  );
}

export interface TetherItem {
  id: string;
  ax: number;
  ay: number;
  x: number;
  y: number;
  color: string;
  active?: boolean;
}

/** Spring tethers from each resting anchor to the card's live position. */
export function TetherLayer({ items }: { items: TetherItem[] }) {
  return (
    <g>
      {items.map((t) => {
        const dist = Math.hypot(t.x - t.ax, t.y - t.ay);
        return (
          <g key={t.id}>
            {dist > 1.5 && (
              <line
                x1={t.ax}
                y1={t.ay}
                x2={t.x}
                y2={t.y}
                stroke={t.color}
                strokeOpacity={t.active ? 0.85 : 0.34}
                strokeWidth={t.active ? 1.6 : 1.1}
                strokeDasharray={t.active ? '4 4' : '2 5'}
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            )}
            <circle
              cx={t.ax}
              cy={t.ay}
              r={4.5}
              fill="var(--color-stage)"
              stroke={t.color}
              strokeOpacity={t.active ? 1 : 0.55}
              strokeWidth={1.2}
            />
            <circle cx={t.ax} cy={t.ay} r={1.5} fill={t.color} fillOpacity={t.active ? 1 : 0.7} />
          </g>
        );
      })}
    </g>
  );
}

export interface VelocityItem {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** Velocity vector, shown only while the card is actually moving. */
export function VelocityLayer({ items }: { items: VelocityItem[] }) {
  return (
    <g>
      {items.map((v) => {
        const speed = Math.hypot(v.vx, v.vy);
        if (speed < 0.35) return null;
        const ux = v.vx / speed;
        const uy = v.vy / speed;
        const len = Math.min(64, Math.max(12, speed * 7));
        const sx = v.x + ux * 6;
        const sy = v.y + uy * 6;
        const ex = v.x + ux * len;
        const ey = v.y + uy * len;
        const hx = ex - ux * 9;
        const hy = ey - uy * 9;
        const px = -uy * 4.2;
        const py = ux * 4.2;
        const opacity = Math.min(0.85, 0.25 + speed * 0.13);
        return (
          <g key={v.id} opacity={opacity}>
            <line
              x1={sx}
              y1={sy}
              x2={hx}
              y2={hy}
              stroke="var(--color-velocity)"
              strokeWidth={1.8}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <polygon
              points={`${ex},${ey} ${hx + px},${hy + py} ${hx - px},${hy - py}`}
              fill="var(--color-velocity)"
            />
            <circle cx={sx} cy={sy} r={2.4} fill="var(--color-velocity)" />
          </g>
        );
      })}
    </g>
  );
}
