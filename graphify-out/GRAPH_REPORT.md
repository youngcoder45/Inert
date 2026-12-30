# Graph Report - css_physics  (2026-12-30)

## Corpus Check
- 23 files · ~13,121 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 198 nodes · 362 edges · 12 communities (9 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `30579937`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App.tsx
- package.json
- PreviewModal.tsx
- BakeOutput.tsx
- presets.ts
- compilerOptions
- baker.ts
- Technical Specification: Physics Engine & CSS Baker
- CSS Physics Playground — Product Requirements & Architecture
- Agents.md

## God Nodes (most connected - your core abstractions)
1. `App()` - 17 edges
2. `compilerOptions` - 16 edges
3. `BakeOutput()` - 11 edges
4. `Canvas()` - 9 edges
5. `Body` - 9 edges
6. `formatBytes()` - 9 edges
7. `PreviewModal()` - 8 edges
8. `SimConfig` - 8 edges
9. `BakeResult` - 8 edges
10. `LiveReplayPane()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `Phase 1: Scaffold & Types` --references--> `Body`  [INFERRED]
  Plan.md → src/types/physics.ts
- `Phase 1: Scaffold & Types` --references--> `SimConfig`  [INFERRED]
  Plan.md → src/types/physics.ts
- `Phase 1: Scaffold & Types` --references--> `BakeOptions`  [INFERRED]
  Plan.md → src/types/physics.ts
- `Phase 1: Scaffold & Types` --references--> `BakeResult`  [INFERRED]
  Plan.md → src/types/physics.ts
- `LiveRecording` --references--> `SimConfig`  [EXTRACTED]
  src/App.tsx → src/types/physics.ts

## Import Cycles
- None detected.

## Communities (12 total, 3 thin omitted)

### Community 0 - "App.tsx"
Cohesion: 0.12
Nodes (24): App(), IconBolt(), IconPlay(), IconPlus(), IconReset(), kickBodies(), LiveFrame, COLLISION_MODES (+16 more)

### Community 1 - "package.json"
Cohesion: 0.08
Nodes (31): dependencies, react@^18.3.1, react-dom@^18.3.1, devDependencies, autoprefixer@^10.4.20, postcss@^8.4.49, tailwindcss@^3.4.17, @types/react@^18.3.12 (+23 more)

### Community 2 - "PreviewModal.tsx"
Cohesion: 0.11
Nodes (29): LiveRecording, Canvas(), handleMove(), CanvasProps, clamp(), DragState, BakedPane(), cloneBodies() (+21 more)

### Community 3 - "BakeOutput.tsx"
Cohesion: 0.13
Nodes (20): Implementation Plan (Step-by-Step), Phase 1: Scaffold & Types, Phase 2: Verlet Physics Engine (~80 lines), Phase 3: Interactive Stage (`Canvas.tsx`), Phase 4: Baker / Compiler (`src/engine/baker.ts`), Phase 5: Synth UI & Live Diff (`SynthPanel.tsx` & `BakeOutput.tsx`), Phase 6: Test & Ship, BakeOutput() (+12 more)

### Community 4 - "presets.ts"
Cohesion: 0.15
Nodes (17): bentoBodies, CARD_LETTERS, circleRadius(), DEFAULT_PRESET, fanAngles, fanBodies, findFreeAnchor(), gridBodies (+9 more)

### Community 5 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+9 more)

### Community 6 - "baker.ts"
Cohesion: 0.25
Nodes (16): bake(), bakeTrack(), bezierAxis(), EASING_CANDIDATES, easingAt(), emitCss(), emitWaapi(), fitCubicBezier() (+8 more)

### Community 7 - "Technical Specification: Physics Engine & CSS Baker"
Cohesion: 0.20
Nodes (9): 1. Verlet Integrator (`src/engine/verlet.ts`), 2. Trajectory Recording (`sampler.ts`), 3. Curve Simplification & Fidelity Dial (`baker.ts`), 4. Code Emitters, A. Pure CSS `@keyframes`, B. `prefers-reduced-motion` Toggle, C. WAAPI Emitter (~12 lines), Forces (+1 more)

### Community 8 - "CSS Physics Playground — Product Requirements & Architecture"
Cohesion: 0.29
Nodes (6): 1. Core Concept, 2. Core User Flow, 3. Technical Stack, 4. Directory Structure, 5. Non-Goals (Keep Scope Tight), CSS Physics Playground — Product Requirements & Architecture

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `package.json` to `App.tsx`, `PreviewModal.tsx`, `BakeOutput.tsx`?**
  _High betweenness centrality (0.195) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11822660098522167 - nodes in this community are weakly interconnected._
- **Why does `Phase 1: Scaffold & Types` connect `BakeOutput.tsx` to `App.tsx`, `PreviewModal.tsx`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.08143939393939394 - nodes in this community are weakly interconnected._
- **Should `PreviewModal.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11428571428571428 - nodes in this community are weakly interconnected._
- **Should `BakeOutput.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13 - nodes in this community are weakly interconnected._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._