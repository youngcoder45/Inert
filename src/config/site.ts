import { PRESETS } from '../engine/presets';

export const SITE = {
  name: 'CSS Physics Playground',
  repoUrl: 'https://github.com/youngcoder45/css_physics',
  repoLabel: 'youngcoder45/css_physics',
  siteUrl: 'https://youngcoder45.github.io/css_physics/',
  homeTitle: 'CSS Physics Playground: squash it, bake it, ship it',
  playgroundTitle: 'Playground | CSS Physics Playground',
  notFoundTitle: 'Page not found | CSS Physics Playground',
  description:
    'A Verlet physics sandbox that records card motion and bakes it into CSS keyframes or WAAPI, with no runtime shipped.',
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
