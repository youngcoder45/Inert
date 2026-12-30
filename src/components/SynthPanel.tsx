import type { CSSProperties } from 'react';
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
  labelNode?: React.ReactNode;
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
        {labelNode ?? <span className="eyebrow">{label}</span>}
        <span className="font-mono text-xs font-semibold tabular-nums text-zinc-100">{display}</span>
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
        <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-wider text-zinc-600">
          <span>{minLabel}</span>
          <span className="truncate text-zinc-500">{hint}</span>
          <span>{maxLabel}</span>
        </div>
      )}
    </label>
  );
}

const COLLISION_MODES: Array<{ id: CollisionMode; label: string; glyph: string }> = [
  { id: 'aabb', label: 'AABB', glyph: '▭' },
  { id: 'circle', label: 'Circle', glyph: '◯' },
];

export default function SynthPanel({ config, roster, onConfigChange, onMassChange }: SynthPanelProps) {
  return (
    <section className="panel p-4 sm:p-5" aria-label="Physics synth controls">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-acid" />
            Synth · physics parameters
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            Tune like an instrument — every change rewrites the next take.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="eyebrow">Collision</span>
          <div className="inline-flex rounded-lg border border-white/10 bg-ink-950/60 p-0.5">
            {COLLISION_MODES.map((mode) => {
              const active = config.collision === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onConfigChange({ collision: mode.id })}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                    active ? 'bg-acid text-ink-950' : 'text-zinc-400 hover:text-white'
                  }`}
                  aria-pressed={active}
                >
                  <span aria-hidden>{mode.glyph}</span>
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <Slider
          label="Stiffness"
          value={config.stiffness}
          min={20}
          max={320}
          step={1}
          display={String(Math.round(config.stiffness))}
          accent="#c6f24e"
          hint="anchor spring k"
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
          accent="#5ad1e6"
          hint="downward pull"
          minLabel="zero-g"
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
          accent="#f5a524"
          hint="retained velocity / frame"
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
          accent="#ff7a66"
          hint="bounce + soft field"
          minLabel="magnet"
          maxLabel="bouncy"
          onChange={(v) => onConfigChange({ repel: v })}
        />
      </div>

      <div className="mt-5 border-t border-dashed border-white/[0.08] pt-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="eyebrow">Per-card mass</span>
          <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-600">
            heavier = more inertia, slower kick
          </span>
        </div>
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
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
                display={`${mass.toFixed(2)} m`}
                accent={card.color}
                onChange={(v) => onMassChange(card.id, v)}
                labelNode={
                  <span className="eyebrow flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: card.color }} />
                    Card {card.label} · mass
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
