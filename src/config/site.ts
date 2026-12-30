import { PRESETS } from '../engine/presets';

export const SITE = {
  name: 'Inert',
  formerName: 'CSS Physics Playground',
  tagline: 'Squash it. Bake it. Ship it.',
  repoUrl: 'https://github.com/youngcoder45/inert',
  repoLabel: 'youngcoder45/inert',
  siteUrl: 'https://youngcoder45.github.io/inert/',
  homeTitle: 'Inert: Squash it. Bake it. Ship it. | CSS motion baker',
  playgroundTitle: 'Playground | Inert CSS physics motion baker',
  notFoundTitle: 'Page not found | Inert',
  description:
    'Inert (formerly CSS Physics Playground) turns Verlet card motion into pure CSS keyframes, WAAPI, or zero-JS HTML. No physics runtime ships.',
  playgroundDescription:
    'Drag cards on a Verlet stage, tune springs and collisions, then bake the take into CSS keyframes or WAAPI with 4 to 60 keyframes per card. No physics runtime ships.',
  notFoundDescription: 'The page you asked for does not exist. Head back to Inert or open the playground.',
} as const;

export interface EndpointItem {
  path: string;
  label: string;
  /** Static file served by the host rather than a client-side route. */
  file?: boolean;
}

export const PAGE_ENDPOINTS: EndpointItem[] = [
  { path: '/', label: 'Home' },
  { path: '/playground', label: 'Interactive studio' },
  { path: '/404.html', label: 'Static host not-found fallback', file: true },
];

export const PRESET_ENDPOINTS: EndpointItem[] = PRESETS.map((preset) => ({
  path: `/playground?preset=${preset.id}`,
  label: preset.name,
}));

export const OUTPUT_ENDPOINTS: EndpointItem[] = [
  { path: '/playground?format=waapi', label: 'WAAPI output format' },
  { path: '/playground?fidelity=60', label: 'High-fidelity keyframes' },
  { path: '/sitemap.xml', label: 'XML sitemap', file: true },
  { path: '/robots.txt', label: 'Crawler rules', file: true },
  { path: '/site.webmanifest', label: 'Web app manifest', file: true },
];
