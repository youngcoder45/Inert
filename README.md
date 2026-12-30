# Inert

**Squash it. Bake it. Ship it.**

Inert (formerly **CSS Physics Playground**) is a browser-based motion studio that turns bouncy physics into declarative CSS. Drag cards around a Verlet stage, record a take, and bake it into pure CSS `@keyframes`, a Web Animations API (WAAPI) snippet, or a standalone HTML page that runs with zero JavaScript.

**Live demo:** [youngcoder45.github.io/Inert](https://youngcoder45.github.io/Inert/)

![Inert homepage: Squash it. Bake it. Ship it.](public/og-image.png)

## Why Inert

Physics-driven interfaces feel alive, but shipping a physics engine to production just to bounce a few cards is expensive. Inert gives you the playful authoring loop without the runtime bill:

- **Author with physics** — springs, gravity, damping, collision modes, and per-card mass, all simulated locally at 60 Hz.
- **Bake declaratively** — sampled trajectories are compressed into cubic-bezier keyframes (4 to 60 per card) with Ramer-Douglas-Peucker simplification and collinear merging.
- **Ship nearly nothing** — export CSS keyframes, WAAPI code, or a self-contained HTML page. CSS output can include a `prefers-reduced-motion` guard.

The physics loop never ships. Only the animation does.

## Features

- **Interactive Verlet stage** — drag cards, trigger impulses, add up to 8 cards, and tune global and per-card physics in real time.
- **Fidelity Dial** — choose 4 to 60 keyframes per card. Lower settings merge harder for tiny payloads; higher settings preserve fast or detailed motion.
- **CSS and WAAPI emitters** — copy or download whichever format fits your stack, with an exact UTF-8 byte badge for each output.
- **Standalone zero-JS export** — a single HTML file with the baked CSS and no `<script>` tag; it plays with JavaScript disabled.
- **Live CSS preview** — replay the compiled animation on a clean stage with no physics loop running.
- **Four starting presets** — Bento Recoil, Magnetic Stack, Card Fan, and Jelly Grid.
- **Homepage with a pulse** — an interactive canvas field of tethered cards and constellation links, plus a short boot loader.
- **Reduced-motion aware** — the studio, homepage loader, canvas field, and baked output all respect `prefers-reduced-motion`.
- **Deploy-ready** — base path, 404 fallback, sitemap, robots, web manifest, Open Graph metadata, JSON-LD, and a GitHub Pages workflow are included.

## Quick start

Requires Node.js 20 or newer.

```bash
npm install
npm run dev       # http://localhost:5173/Inert/
npm run build     # typecheck + production build into dist/
npm run preview   # http://localhost:4173/Inert/
npm run typecheck
```

Inert lives under the `/Inert/` base path by default so it matches its GitHub Pages URL. To host it at a domain root or another path, set `VITE_BASE_PATH` at build time:

```bash
# Root deployment (https://example.com/)
VITE_BASE_PATH=/ npm run build

# Another project path (https://example.com/demo/)
VITE_BASE_PATH=/demo/ npm run build
```

The client router reads Vite's `BASE_URL`, so internal links and asset URLs follow the chosen base automatically. Canonical, sitemap, and manifest URLs live in `src/config/site.ts`, `public/`, and `index.html`; update those if you move the site to a different origin.

## Routes and endpoints

Everything is served under the `/Inert/` base in production.

| App path | Deployed URL | What it is |
| --- | --- | --- |
| `/` | `/Inert/` | Homepage: hero, about, presets, FAQ, endpoint index |
| `/playground` | `/Inert/playground` | Interactive Verlet studio |
| `/404.html` | `/Inert/404.html` | Static-host 404 fallback; renders the client 404 page |
| `/sitemap.xml` | `/Inert/sitemap.xml` | XML sitemap |
| `/robots.txt` | `/Inert/robots.txt` | Crawler rules and sitemap pointer |
| `/site.webmanifest` | `/Inert/site.webmanifest` | Web app manifest |
| `/favicon.svg` | `/Inert/favicon.svg` | Site icon |
| `/og-image.png` | `/Inert/og-image.png` | Social share card (1200×630) |

### Playground query parameters

The studio reads deep-link parameters on load:

| Parameter | Values | Effect |
| --- | --- | --- |
| `preset` | `bento`, `stack`, `fan`, `jelly` | Loads that starting preset |
| `format` | `css`, `waapi` | Selects the initial output format |
| `fidelity` | `4` to `60` | Sets the Fidelity Dial keyframe budget |

Examples:

```text
/Inert/playground?preset=jelly
/Inert/playground?preset=fan&format=waapi&fidelity=48
```

## How the bake works

1. **Simulate** — `stepVerlet` advances the stage on a fixed 60 Hz timestep with anchor springs, gravity, damping, soft repulsion, and circle or AABB collisions.
2. **Record** — each take samples every card's position and rotation until the stage settles (or after 2.5 seconds), then rebases the samples onto the resting pose.
3. **Bake** — the Fidelity Dial sets the target keyframe budget per card. A binary search finds the Ramer-Douglas-Peucker tolerance that lands on that budget, collinear points are merged, and each segment gets a `cubic-bezier` easing.
4. **Emit** — CSS keyframes, WAAPI keyframe objects, or a standalone HTML document. Byte counts are measured from the actual encoded strings, and the CSS emitter can append a reduced-motion guard.

## Presets

| Preset | Cards | Collision | Character |
| --- | --- | --- | --- |
| Bento Recoil | 4 | AABB | Bouncy anchors with mixed card sizes |
| Magnetic Stack | 4 | Circle | Tight, damped column of bars |
| Card Fan | 4 | Circle | Wide arc of cards with stronger gravity |
| Jelly Grid | 6 | AABB | Soft, squishy grid |

## Project structure

```text
.
├── .github/workflows/deploy.yml   # GitHub Pages build and deploy
├── index.html                     # Document shell, SEO and JSON-LD
├── public/                        # robots, sitemap, manifest, favicon, OG image
├── src/
│   ├── components/                # Stage, synth panel, bake output, preview, homepage pieces
│   ├── config/site.ts             # Site name, URLs, route and endpoint lists
│   ├── engine/
│   │   ├── verlet.ts              # Fixed-step Verlet integrator and collisions
│   │   ├── baker.ts               # RDP + collinear merge, CSS and WAAPI emitters
│   │   └── presets.ts             # Card seeds and tuned presets
│   ├── pages/
│   │   ├── Home.tsx               # Landing page, FAQ, endpoint index
│   │   ├── Playground.tsx         # Studio screen and recording pipeline
│   │   └── NotFound.tsx           # Client-side 404 page
│   ├── router.tsx                 # Base-aware History API router
│   ├── utils/
│   │   ├── exportHtml.ts          # Standalone zero-JS HTML export
│   │   ├── formatBytes.ts         # Exact byte formatter
│   │   └── seo.ts                 # Per-route title, description, canonical, OG tags
│   ├── index.css                  # Design tokens, components, keyframes
│   └── main.tsx                   # Entry point, lazy routes
├── Architechture.md               # Original product requirements and architecture
├── Plan.md
└── Spec.md
```

## Deployment

### GitHub Pages (recommended)

The repository includes `.github/workflows/deploy.yml`, which builds with `VITE_BASE_PATH=/Inert/` and publishes `dist/` with the official Pages actions.

GitHub Pages project-site paths are case-sensitive and follow the repository name. This repository is `Inert`, so the live URL is `https://youngcoder45.github.io/Inert/`. Keep `VITE_BASE_PATH`, `siteUrl`, the sitemap, robots file, `index.html` URLs, and workflow base aligned with that casing. Renaming the repository to lowercase `inert` also requires changing those values to `/inert/`.

1. Push the repository to `youngcoder45/Inert` (or update `repoUrl`, `siteUrl`, `public/robots.txt`, `public/sitemap.xml`, `index.html`, and the workflow base path if your repository name differs).
2. In GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**. Do this before the first workflow run.
3. Push to `main` or run the workflow manually.

The build automatically copies `index.html` to `404.html`, so unknown paths on a static host boot the app shell and render Inert's 404 page at the original URL. `public/.nojekyll` keeps the artifact untouched by Jekyll.

**Troubleshooting `Get Pages site failed ... Not Found`**

`actions/configure-pages` returns this when GitHub Pages has not been enabled for the repository yet, or when its source is still set to a branch instead of GitHub Actions. `GITHUB_TOKEN` cannot create the Pages site by itself. Fix it with one of these:

- **Manual (recommended):** open **Settings → Pages**, set **Source** to **GitHub Actions**, then open the **Actions** tab, select the failed run, and choose **Re-run all jobs** (or push a new commit).
- **Automatic first-run enablement:** create a repository secret named `PAGES_TOKEN` containing a PAT (classic `repo` scope) or a GitHub App token with `pages: write` and `administration: write`. The workflow passes this secret to `actions/configure-pages` with `enablement` turned on; if the secret is absent it falls back to `GITHUB_TOKEN` and expects Pages to be enabled manually.

### Any static host

```bash
npm run build
```

Upload `dist/`. The default output targets `/Inert/`; rebuild with `VITE_BASE_PATH=/` for a root deployment. Configure the host to serve `404.html` (or rewrite unknown paths to `index.html`) so client routes resolve.

## Accessibility and performance

- `prefers-reduced-motion: reduce` skips the boot loader, replaces the hero canvas with a single static frame, and shortens CSS transitions and animations. The studio and baked CSS respect it too.
- Focus-visible outlines, semantic landmarks, labelled controls, and a keyboard-scrollable code sample are built in.
- The canvas field pauses when off-screen or when the tab is hidden, and caps device pixel ratio at 2.
- The playground and 404 routes are lazy-loaded chunks; the homepage warms the studio chunk on pointer or keyboard intent.
- No animation, physics, or routing libraries — just React, TypeScript, Tailwind CSS, and browser APIs.

## Tech stack

- [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite 5](https://vite.dev/)
- [Tailwind CSS 3](https://tailwindcss.com/)
- Instrument Sans and JetBrains Mono via Google Fonts

## More docs

- [Architechture.md](Architechture.md) — product requirements and system design
- [Plan.md](Plan.md) — implementation plan
- [Spec.md](Spec.md) — feature specification
