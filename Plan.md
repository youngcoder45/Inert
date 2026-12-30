# Implementation Plan (Step-by-Step)

Use this checklist to track progress across your Build → Engineer → Test → Ship agents.

## Phase 1: Scaffold & Types
- [ ] Initialize Vite + React + TypeScript + Tailwind CSS project.
- [ ] Define `src/types/physics.ts` (`Body`, `SimConfig`, `SampleFrame`, `BakeOptions`, `BakeResult`).
- [ ] Create `src/utils/formatBytes.ts` to compute exact byte size of compiled CSS string.

## Phase 2: Verlet Physics Engine (~80 lines)
- [ ] Implement `stepVerlet(bodies, config, dt)` in `src/engine/verlet.ts`.
- [ ] Add anchor spring force (`stiffness`).
- [ ] Add global `gravity` and `damping`.
- [ ] Add Circle & AABB collision resolution with configurable `repel` strength and `mass`.
- [ ] Verify stability when dragging aggressively (clamp max velocity / NaN guard).

## Phase 3: Interactive Stage (`Canvas.tsx`)
- [ ] Render draggable cards with anchor tether SVG lines and live velocity vectors.
- [ ] Add buttons: **+ Add Card**, **Reset Positions**, **Trigger Impulse**, and preset selector (*Bento Recoil*, *Magnetic Stack*, *Card Fan*).
- [ ] On pointer release, automatically record simulation frames until settled.

## Phase 4: Baker / Compiler (`src/engine/baker.ts`)
- [ ] Implement Ramer-Douglas-Peucker simplification for `SamplePoint[]`.
- [ ] Wire the **Fidelity Dial** (`4` → `60` keyframes) to live-recompute output without re-running physics.
- [ ] Emit both **CSS `@keyframes`** and **WAAPI** formats.
- [ ] Support `prefers-reduced-motion` checkbox toggle.

## Phase 5: Synth UI & Live Diff (`SynthPanel.tsx` & `BakeOutput.tsx`)
- [ ] Build tactile studio UI: dark canvas, grid backdrop, synth-style sliders for `stiffness`, `gravity`, `damping`, `repel`, `mass`, and `fidelity`.
- [ ] Display live byte size badge (e.g., `1.1 KB`) next to the code header.
- [ ] Add **Copy Code** button with confirmation toast.
- [ ] Add **Preview Baked CSS** toggle that animates a cloned set of cards purely with the generated `@keyframes` (zero JS loop).

## Phase 6: Test & Ship
- [ ] Verify exported CSS runs identically in a standalone HTML file with JavaScript disabled.
- [ ] Confirm `prefers-reduced-motion` toggle emits valid media query.
- [ ] Run `npm run build` and check for zero TypeScript errors.