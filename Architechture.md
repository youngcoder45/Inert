# Inert (CSS Physics Playground) — Product Requirements & Architecture

> **Tagline:** Authoring is weird and squashy. Shipping is boring and declarative.

## 1. Core Concept
A browser-based physics authoring studio where designers and engineers drop cards onto a canvas, connect/collide them using a tiny ~80-line Verlet physics integrator, tune parameters like a synthesizer, and **compile ("Bake")** the resulting trajectories into **zero-JS CSS `@keyframes`** (using `translate3d` + `cubic-bezier`) or a **12-line WAAPI** snippet.

The physics runtime **never ships** to production.

---

## 2. Core User Flow
1. **Stage & Arrange:** Drop cards/nodes onto the interactive canvas (or load a preset: *Bento Recoil*, *Magnetic Stack*, *Card Fan*, *Jelly Grid*).
2. **Interact:** Drag any card to apply impulse/velocity. Neighboring cards recoil, overshoot, collide (Circle/AABB), and settle back toward their anchors.
3. **Tune (Synth Controls):** Adjust global and per-node physics sliders:
   - `stiffness` (spring tension toward anchor)
   - `gravity` (vertical pull)
   - `damping` (air friction / velocity decay)
   - `repel` (radial repulsion force / collision bounce)
   - `mass` (per-card inertia)
4. **Bake:** Click **Bake → CSS** (or **WAAPI**). The studio:
   - Samples the recorded simulation trajectory at 60fps.
   - Merges collinear segments (Ramer-Douglas-Peucker simplification).
   - Fits `cubic-bezier` easing or outputs discrete percentage stops controlled by the **Fidelity Dial** (`6` to `60` keyframes).
   - Displays live byte-size (`1.1 KB`, `5.8 KB`, etc.) and live diff as you scrub the Fidelity Dial.
   - Optionally wraps output in `@media (prefers-reduced-motion: reduce)` fallback rules.
5. **Preview & Export:** Toggle **"Preview Baked (Zero-JS)"** to run the exact compiled CSS side-by-side against the live Verlet sim, then copy to clipboard or download `.css` / `.html`.

---

## 3. Technical Stack
- **Framework:** React + TypeScript + Vite (or single-file HTML/Vanilla TS if ultra-lightweight is preferred).
- **Styling:** Tailwind CSS (dark studio aesthetic, monospace readouts, tactile slider thumbs).
- **Physics Engine:** Pure TypeScript, zero external dependencies (`src/engine/verlet.ts`, ~80 lines).
- **Compiler / Baker:** Pure TypeScript (`src/engine/baker.ts`):
  - `sampler.ts`: Captures `[t, x, y, rot]` frames at 60Hz.
  - `simplify.ts`: Ramer-Douglas-Peucker (RDP) curve simplification + collinear segment merging.
  - `emitter.ts`: Formats `@keyframes` CSS, `prefers-reduced-motion` clamp, and WAAPI `element.animate()` output.

---

## 4. Directory Structure
```text
css-physics-playground/
├── PRD.md
├── TECHNICAL_SPEC.md
├── IMPLEMENTATION_PLAN.md
├── AGENT_PROMPT.md
├── index.html
├── package.json
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── types/
    │   └── physics.ts          # Node, Spring, SimConfig, BakeOptions, KeyframeData
    ├── engine/
    │   ├── verlet.ts           # ~80-line Verlet integrator + AABB/circle collision
    │   ├── presets.ts          # Built-in layouts (Bento Recoil, Magnetic Stack, etc.)
    │   └── baker.ts            # Sampling -> RDP simplification -> CSS / WAAPI compiler
    ├── components/
    │   ├── Canvas.tsx          # Interactive drag canvas + SVG spring/velocity overlays
    │   ├── SynthPanel.tsx      # Stiffness, gravity, damping, repel, fidelity sliders
    │   ├── BakeOutput.tsx      # Syntax-highlighted CSS/WAAPI output + live byte size
    │   └── PreviewModal.tsx    # Live Zero-JS playback comparison
    └── utils/
        └── formatBytes.ts      # Exact UTF-8 byte & gzip-estimate calculator
```

---

## 5. Non-Goals (Keep Scope Tight)
- No 3D WebGL / Matter.js / Box2D dependencies.
- No backend, auth, or database. All state lives in-memory (with optional URL hash sharing later).
- No general-purpose video timeline editor — baking is driven directly by recorded physical motion.