import type { CSSProperties, ReactNode } from 'react';
import type { CollisionMode, SimConfig } from '../types/physics';

export interface RosterItem {
  id: string;
  label: string;
  color: string;
}

interface SynthPanelProps {
  config: SimConfig;
  roster: RosterItem[];
  onConfigChange: (patch: Partial<SimConfig>) => void;
  onMassChange: (id: string, mass: number) => void;
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  accent: string;
  hint?: string;
  minLabel?: string;
  maxLabel?: string;
  labelNode?: ReactNode;
  onChange: (value: number) => void;
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  accent,
  hint,
  minLabel,
  maxLabel,
  labelNode,
  onChange,
}: SliderProps) {
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  return (
    <label className="block">
      <div className="flex items-baseline justify-between gap-2">
        {labelNode ?? <span className="text-[13px] text-muted">{label}</span>}
        <span className="font-mono text-xs font-medium tabular-nums text-ink">{display}</span>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="synth-slider mt-2"
        style={{ '--fill': `${pct}%`, '--accent': accent } as CSSProperties}
      />
      {(minLabel || maxLabel || hint) && (
        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-faint">
          <span>{minLabel}</span>
          <span className="truncate">{hint}</span>
          <span>{maxLabel}</span>
        </div>
      )}
    </label>
  );
}

const COLLISION_MODES: Array<{ id: CollisionMode; label: string }> = [
  { id: 'aabb', label: 'AABB' },
  { id: 'circle', label: 'Circle' },
];

const SIGNAL = 'var(--color-signal)';

export default function SynthPanel({ config, roster, onConfigChange, onMassChange }: SynthPanelProps) {
  return (
    <section className="panel p-4 sm:p-5" aria-label="Physics controls">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-[15px] font-semibold text-ink">Physics controls</h2>
          <p className="mt-0.5 text-xs text-muted">Every change rewrites the next take.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-faint" id="collision-label">
            Collision
          </span>
          <div
            className="inline-flex rounded-[var(--radius-control)] border border-line bg-ground p-0.5"
            role="group"
            aria-labelledby="collision-label"
          >
            {COLLISION_MODES.map((mode) => {
              const active = config.collision === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onConfigChange({ collision: mode.id })}
                  aria-pressed={active}
                  className={`h-7 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                    active ? 'bg-signal text-signal-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <Slider
          label="Stiffness"
          value={config.stiffness}
          min={20}
          max={320}
          step={1}
          display={String(Math.round(config.stiffness))}
          accent={SIGNAL}
          hint="anchor spring"
          minLabel="soft"
          maxLabel="rigid"
          onChange={(v) => onConfigChange({ stiffness: v })}
        />
        <Slider
          label="Gravity"
          value={config.gravity}
          min={0}
          max={900}
          step={10}
          display={`${Math.round(config.gravity)} px/s²`}
          accent={SIGNAL}
          hint="downward pull"
          minLabel="zero g"
          maxLabel="heavy"
          onChange={(v) => onConfigChange({ gravity: v })}
        />
        <Slider
          label="Damping"
          value={config.damping}
          min={0.8}
          max={0.99}
          step={0.001}
          display={config.damping.toFixed(3)}
          accent={SIGNAL}
          hint="velocity kept per frame"
          minLabel="dead"
          maxLabel="ringy"
          onChange={(v) => onConfigChange({ damping: v })}
        />
        <Slider
          label="Repel"
          value={config.repel}
          min={0}
          max={1}
          step={0.01}
          display={config.repel.toFixed(2)}
          accent={SIGNAL}
          hint="bounce and soft field"
          minLabel="magnetic"
          maxLabel="bouncy"
          onChange={(v) => onConfigChange({ repel: v })}
        />
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="text-[13px] font-medium text-ink">Card mass</h3>
          <span className="text-[11px] text-faint">Heavier cards carry more inertia and take a slower kick.</span>
        </div>
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {roster.map((card) => {
            const mass = config.masses[card.id] ?? 1;
            return (
              <Slider
                key={card.id}
                label={`Mass card ${card.label}`}
                value={mass}
                min={0.3}
                max={3}
                step={0.05}
                display={mass.toFixed(2)}
                accent={card.color}
                onChange={(v) => onMassChange(card.id, v)}
                labelNode={
                  <span className="flex items-center gap-2 text-[13px] text-muted">
                    <span
                      className="h-2.5 w-2.5 rounded-[3px]"
                      style={{ backgroundColor: card.color }}
                      aria-hidden="true"
                    />
                    Card {card.label} mass
                  </span>
                }
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
