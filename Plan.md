# Implementation Plan (Step-by-Step)

Use this checklist to track progress across your Build → Engineer → Test → Ship agents.

## Phase 1: Scaffold & Types
- [x] Initialize Vite + React + TypeScript + Tailwind CSS project.
- [x] Define `src/types/physics.ts` (`Body`, `SimConfig`, `SampleFrame`, `BakeOptions`, `BakeResult`).
- [x] Create `src/utils/formatBytes.ts` to compute exact byte size of compiled CSS string.

## Phase 2: Verlet Physics Engine (~80 lines)
- [x] Implement `stepVerlet(bodies, config, dt)` in `src/engine/verlet.ts`.
- [x] Add anchor spring force (`stiffness`).
- [x] Add global `gravity` and `damping`.
- [x] Add Circle & AABB collision resolution with configurable `repel` strength and `mass`.
- [x] Verify stability when dragging aggressively (clamp max velocity / NaN guard).

## Phase 3: Interactive Stage (`Canvas.tsx`)
- [x] Render draggable cards with anchor tether SVG lines and live velocity vectors.
- [x] Add buttons: **+ Add Card**, **Reset Positions**, **Trigger Impulse**, and preset selector (*Bento Recoil*, *Magnetic Stack*, *Card Fan*).
- [x] On pointer release, automatically record simulation frames until settled.

## Phase 4: Baker / Compiler (`src/engine/baker.ts`)
- [x] Implement Ramer-Douglas-Peucker simplification for `SamplePoint[]`.
- [x] Wire the **Fidelity Dial** (`4` → `60` keyframes) to live-recompute output without re-running physics.
- [x] Emit both **CSS `@keyframes`** and **WAAPI** formats.
- [x] Support `prefers-reduced-motion` checkbox toggle.

## Phase 5: Synth UI & Live Diff (`SynthPanel.tsx` & `BakeOutput.tsx`)
- [x] Build tactile studio UI: dark canvas, grid backdrop, synth-style sliders for `stiffness`, `gravity`, `damping`, `repel`, `mass`, and `fidelity`.
- [x] Display live byte size badge (e.g., `1.1 KB`) next to the code header.
- [x] Add **Copy Code** button with confirmation toast.
- [x] Add **Preview Baked CSS** toggle that animates a cloned set of cards purely with the generated `@keyframes` (zero JS loop).

## Phase 6: Test & Ship
- [x] Verify exported CSS runs identically in a standalone HTML file with JavaScript disabled.
- [x] Confirm `prefers-reduced-motion` toggle emits valid media query.
- [x] Run `npm run build` and check for zero TypeScript errors.