# Graph Report - css_physics  (2026-12-30)

## Corpus Check
- 31 files · ~18,872 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 1, .webmanifest 1, .xml 1)

## Summary
- 257 nodes · 489 edges · 16 communities (12 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `efa2d468`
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
- Home.tsx
- Agents.md
- BackgroundField.tsx
- Implementation Plan (Step-by-Step)

## God Nodes (most connected - your core abstractions)
1. `PlaygroundPage()` - 19 edges
2. `compilerOptions` - 16 edges
3. `HomePage()` - 13 edges
4. `react` - 12 edges
5. `BakeOutput()` - 11 edges
6. `Link()` - 10 edges
7. `BackgroundField()` - 9 edges
8. `Body` - 9 edges
9. `Canvas()` - 9 edges
10. `formatBytes()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `Phase 1: Scaffold & Types` --references--> `SimConfig`  [INFERRED]
  Plan.md → src/types/physics.ts
- `Phase 1: Scaffold & Types` --references--> `Body`  [INFERRED]
  Plan.md → src/types/physics.ts
- `Phase 1: Scaffold & Types` --references--> `BakeOptions`  [INFERRED]
  Plan.md → src/types/physics.ts
- `Phase 1: Scaffold & Types` --references--> `BakeResult`  [INFERRED]
  Plan.md → src/types/physics.ts
- `HomePage()` --calls--> `BackgroundField()`  [EXTRACTED]
  src/pages/Home.tsx → src/components/BackgroundField.tsx

## Import Cycles
- None detected.

## Communities (16 total, 4 thin omitted)

### Community 0 - "App.tsx"
Cohesion: 0.11
Nodes (33): CanvasProps, COLLISION_MODES, RosterItem, Slider(), SliderProps, SynthPanel(), SynthPanelProps, getPreset() (+25 more)

### Community 1 - "package.json"
Cohesion: 0.07
Nodes (32): dependencies, react@^18.3.1, react-dom@^18.3.1, devDependencies, autoprefixer@^10.4.20, postcss@^8.4.49, tailwindcss@^3.4.17, @types/react@^18.3.12 (+24 more)

### Community 2 - "PreviewModal.tsx"
Cohesion: 0.14
Nodes (21): Canvas(), handleMove(), clamp(), DragState, BakedPane(), cloneBodies(), fmtInt(), IconClose() (+13 more)

### Community 3 - "BakeOutput.tsx"
Cohesion: 0.22
Nodes (13): Phase 1: Scaffold & Types, BakeOutput(), BakeOutputProps, FORMATS, highlightLine(), IconCheck(), IconCopy(), IconDownload() (+5 more)

### Community 4 - "presets.ts"
Cohesion: 0.16
Nodes (16): bentoBodies, CARD_LETTERS, circleRadius(), DEFAULT_PRESET, fanAngles, fanBodies, findFreeAnchor(), gridBodies (+8 more)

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

### Community 9 - "Home.tsx"
Cohesion: 0.10
Nodes (34): BrandMark(), BrandMarkProps, CARDS, LoadingScreen(), LoadingScreenProps, EndpointItem, OUTPUT_ENDPOINTS, PAGE_ENDPOINTS (+26 more)

### Community 13 - "BackgroundField.tsx"
Cohesion: 0.19
Nodes (12): BackgroundField(), BackgroundFieldProps, CARD_BLUEPRINTS, CardBlueprint, clamp(), FieldCard, FieldNode, mulberry32() (+4 more)

### Community 14 - "Implementation Plan (Step-by-Step)"
Cohesion: 0.29
Nodes (6): Implementation Plan (Step-by-Step), Phase 2: Verlet Physics Engine (~80 lines), Phase 3: Interactive Stage (`Canvas.tsx`), Phase 4: Baker / Compiler (`src/engine/baker.ts`), Phase 5: Synth UI & Live Diff (`SynthPanel.tsx` & `BakeOutput.tsx`), Phase 6: Test & Ship

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `package.json` to `App.tsx`, `PreviewModal.tsx`, `BakeOutput.tsx`, `Home.tsx`, `BackgroundField.tsx`?**
  _High betweenness centrality (0.248) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1066066066066066 - nodes in this community are weakly interconnected._
- **Why does `Phase 1: Scaffold & Types` connect `BakeOutput.tsx` to `App.tsx`, `Implementation Plan (Step-by-Step)`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06827880512091039 - nodes in this community are weakly interconnected._
- **Why does `Implementation Plan (Step-by-Step)` connect `Implementation Plan (Step-by-Step)` to `BakeOutput.tsx`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Should `PreviewModal.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14461538461538462 - nodes in this community are weakly interconnected._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._