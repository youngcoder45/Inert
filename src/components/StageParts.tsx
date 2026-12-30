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

/** Inner artwork of a card, centred on (0, 0). Reused by live + baked stages. */
export function CardVisual({ card, active = false }: CardVisualProps) {
  const { label, color, w, h, mass } = card;
  const short = Math.min(w, h);
  const fs = Math.min(30, Math.max(15, short * 0.17));
  const small = Math.min(10, Math.max(7.5, short * 0.047));
  const inset = Math.min(18, short * 0.09);
  const compact = h < 110;
  const rx = Math.min(20, short * 0.14);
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
        fill={active ? '#181c26' : '#11141b'}
        stroke={color}
        strokeOpacity={active ? 0.95 : 0.48}
        strokeWidth={active ? 2 : 1.2}
      />
      <rect
        x={-w / 2 + 2}
        y={-h / 2 + 2}
        width={w - 4}
        height={h - 4}
        rx={Math.max(2, rx - 2)}
        fill={color}
        opacity={active ? 0.1 : 0.045}
      />
      <circle cx={w * 0.26} cy={h * 0.2} r={short * 0.3} fill={color} opacity={0.045} />
      <line
        x1={-w / 2 + rx + 6}
        y1={-h / 2 + 1.2}
        x2={w / 2 - rx - 6}
        y2={-h / 2 + 1.2}
        stroke="#ffffff"
        strokeOpacity={0.16}
        strokeWidth={1}
      />

      {/* signal LED + big card letter */}
      <circle cx={left + 4} cy={top + fs * 0.6} r={Math.min(4.5, fs * 0.17)} fill={color} />
      <text
        x={left + 14}
        y={top + fs}
        fill="#f4f4f5"
        fontFamily="'JetBrains Mono', ui-monospace, monospace"
        fontSize={fs}
        fontWeight={700}
        letterSpacing={-0.5}
      >
        {label}
      </text>

      {/* grip dots */}
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx={w / 2 - inset - 3}
          cy={-h / 2 + inset + 4 + i * Math.min(7, short * 0.05)}
          r={1.35}
          fill="#ffffff"
          opacity={0.24}
        />
      ))}

      {compact ? (
        <text
          x={left}
          y={h / 2 - inset - 1}
          fill="#ffffff"
          fillOpacity={0.62}
          fontFamily="'JetBrains Mono', ui-monospace, monospace"
          fontSize={small}
          letterSpacing={1.1}
        >
          CARD {label}
          <tspan fill={color} fillOpacity={0.95}>{` · M ${mass.toFixed(1)}`}</tspan>
        </text>
      ) : (
        <>
          <text
            x={left}
            y={h / 2 - inset - small * 2}
            fill="#ffffff"
            fillOpacity={0.55}
            fontFamily="'JetBrains Mono', ui-monospace, monospace"
            fontSize={small}
            letterSpacing={1.4}
          >
            CARD {label}
          </text>
          <text
            x={left}
            y={h / 2 - inset}
            fill={color}
            fillOpacity={0.95}
            fontFamily="'JetBrains Mono', ui-monospace, monospace"
            fontSize={small}
            letterSpacing={1.1}
            fontWeight={600}
          >
            MASS {mass.toFixed(2)}
          </text>
        </>
      )}

      {/* baseline tick marks */}
      <g opacity={0.3} stroke="#ffffff" strokeWidth={1}>
        <line x1={-w / 2 + inset} y1={h / 2 - 2.2} x2={-w / 2 + inset + 12} y2={h / 2 - 2.2} />
        <line x1={w / 2 - inset - 12} y1={h / 2 - 2.2} x2={w / 2 - inset} y2={h / 2 - 2.2} />
      </g>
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
  const Arrow = ({ x, y, color, active }: { x: number; y: number; color: string; active?: boolean }) => (
    <g>
      <circle cx={x} cy={y} r={4.5} fill="#0c0e13" stroke={color} strokeOpacity={active ? 0.95 : 0.55} strokeWidth={1.2} />
      <circle cx={x} cy={y} r={1.4} fill={color} fillOpacity={active ? 1 : 0.7} />
      <line x1={x - 9} y1={y} x2={x - 6} y2={y} stroke={color} strokeOpacity={0.4} strokeWidth={1} />
      <line x1={x + 6} y1={y} x2={x + 9} y2={y} stroke={color} strokeOpacity={0.4} strokeWidth={1} />
      <line x1={x} y1={y - 9} x2={x} y2={y - 6} stroke={color} strokeOpacity={0.4} strokeWidth={1} />
      <line x1={x} y1={y + 6} x2={x} y2={y + 9} stroke={color} strokeOpacity={0.4} strokeWidth={1} />
    </g>
  );
  return (
    <g>
      {items.map((t) => {
        const dist = Math.hypot(t.x - t.ax, t.y - t.ay);
        return (
          <g key={t.id}>
            {dist > 1.5 && (
              <>
                <line
                  x1={t.ax}
                  y1={t.ay}
                  x2={t.x}
                  y2={t.y}
                  stroke={t.color}
                  strokeOpacity={t.active ? 0.7 : 0.24}
                  strokeWidth={t.active ? 1.5 : 1}
                  strokeDasharray={t.active ? '4 4' : '2 5'}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1={t.ax}
                  y1={t.ay}
                  x2={t.x}
                  y2={t.y}
                  stroke={t.color}
                  strokeOpacity={t.active ? 0.22 : 0.06}
                  strokeWidth={t.active ? 6 : 3}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}
            <Arrow x={t.ax} y={t.ay} color={t.color} active={t.active} />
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

/** Faint cyan velocity vector, shown only while the card is actually moving. */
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
              stroke="#5ad1e6"
              strokeWidth={1.8}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <polygon points={`${ex},${ey} ${hx + px},${hy + py} ${hx - px},${hy - py}`} fill="#5ad1e6" />
            <circle cx={sx} cy={sy} r={2.4} fill="#5ad1e6" />
          </g>
        );
      })}
    </g>
  );
}

export const STAGE_LABEL_STYLE = {
  fontFamily: "'JetBrains Mono', ui-monospace, monospace",
  letterSpacing: '0.16em',
} as const;
