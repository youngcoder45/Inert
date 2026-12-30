# Graph Report - css_physics  (2026-12-30)

## Corpus Check
- 34 files · ~21,847 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .webmanifest 1, .xml 1)

## Summary
- 325 nodes · 579 edges · 16 communities (12 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `27ce2e8d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Playground.tsx
- package.json
- PreviewModal.tsx
- baker.ts
- presets.ts
- compilerOptions
- steps
- Implementation Plan (Step-by-Step)
- deploy.yml
- Home.tsx
- Agents.md
- BackgroundField.tsx
- Inert

## God Nodes (most connected - your core abstractions)
1. `PlaygroundPage()` - 19 edges
2. `compilerOptions` - 16 edges
3. `HomePage()` - 14 edges
4. `react` - 13 edges
5. `BakeOutput()` - 11 edges
6. `Link()` - 10 edges
7. `Body` - 9 edges
8. `BackgroundField()` - 9 edges
9. `Canvas()` - 9 edges
10. `formatBytes()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `How the bake works` --references--> `stepVerlet()`  [INFERRED]
  README.md → src/engine/verlet.ts
- `Phase 1: Scaffold & Types` --references--> `SimConfig`  [INFERRED]
  Plan.md → src/types/physics.ts
- `Phase 1: Scaffold & Types` --references--> `Body`  [INFERRED]
  Plan.md → src/types/physics.ts
- `Phase 1: Scaffold & Types` --references--> `BakeOptions`  [INFERRED]
  Plan.md → src/types/physics.ts
- `Phase 1: Scaffold & Types` --references--> `BakeResult`  [INFERRED]
  Plan.md → src/types/physics.ts

## Import Cycles
- None detected.

## Communities (16 total, 4 thin omitted)

### Community 0 - "Playground.tsx"
Cohesion: 0.13
Nodes (27): CanvasProps, COLLISION_MODES, RosterItem, Slider(), SliderProps, SynthPanel(), SynthPanelProps, getPreset() (+19 more)

### Community 1 - "package.json"
Cohesion: 0.06
Nodes (29): description, devDependencies, autoprefixer@^10.4.20, postcss@^8.4.49, tailwindcss@^3.4.17, @types/react@^18.3.12, @types/react-dom@^18.3.1, typescript@^5.7.2 (+21 more)

### Community 2 - "PreviewModal.tsx"
Cohesion: 0.16
Nodes (19): Canvas(), handleMove(), clamp(), DragState, BakedPane(), cloneBodies(), fmtInt(), IconClose() (+11 more)

### Community 3 - "baker.ts"
Cohesion: 0.10
Nodes (37): Phase 1: Scaffold & Types, BakeOutput(), BakeOutputProps, FORMATS, highlightLine(), IconCheck(), IconCopy(), IconDownload() (+29 more)

### Community 4 - "presets.ts"
Cohesion: 0.15
Nodes (17): bentoBodies, CARD_LETTERS, circleRadius(), DEFAULT_PRESET, fanAngles, fanBodies, findFreeAnchor(), gridBodies (+9 more)

### Community 5 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+9 more)

### Community 6 - "steps"
Cohesion: 0.09
Nodes (23): runs-on, steps, environment, needs, runs-on, steps, VITE_BASE_PATH, name (+15 more)

### Community 7 - "Implementation Plan (Step-by-Step)"
Cohesion: 0.08
Nodes (21): 1. Core Concept, 2. Core User Flow, 3. Technical Stack, 4. Directory Structure, 5. Non-Goals (Keep Scope Tight), Inert (CSS Physics Playground) — Product Requirements & Architecture, Implementation Plan (Step-by-Step), Phase 2: Verlet Physics Engine (~80 lines) (+13 more)

### Community 8 - "deploy.yml"
Cohesion: 0.15
Nodes (12): concurrency, cancel-in-progress, group, name, on, push, workflow_dispatch, permissions (+4 more)

### Community 9 - "Home.tsx"
Cohesion: 0.08
Nodes (46): dependencies, react@^18.3.1, react-dom@^18.3.1, react, react-dom, BrandMark(), BrandMarkProps, CARDS (+38 more)

### Community 13 - "BackgroundField.tsx"
Cohesion: 0.19
Nodes (12): BackgroundField(), BackgroundFieldProps, CARD_BLUEPRINTS, CardBlueprint, clamp(), FieldCard, FieldNode, mulberry32() (+4 more)

### Community 14 - "Inert"
Cohesion: 0.13
Nodes (15): Accessibility and performance, Any static host, Deployment, Features, GitHub Pages (recommended), How the bake works, Inert, More docs (+7 more)

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Home.tsx` to `Playground.tsx`, `package.json`, `PreviewModal.tsx`, `baker.ts`, `BackgroundField.tsx`?**
  _High betweenness centrality (0.213) - this node is a cross-community bridge._
- **Should `Playground.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12643678160919541 - nodes in this community are weakly interconnected._
- **Why does `stepVerlet()` connect `Playground.tsx` to `PreviewModal.tsx`, `Inert`?**
  _High betweenness centrality (0.132) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06153846153846154 - nodes in this community are weakly interconnected._
- **Why does `Inert` connect `Inert` to `Implementation Plan (Step-by-Step)`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Should `baker.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09856035437430787 - nodes in this community are weakly interconnected._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._