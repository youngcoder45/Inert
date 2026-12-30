import { SITE } from '../config/site';

interface SeoInput {
  title: string;
  description: string;
  /** App-relative route, for example "/" or "/playground". */
  path: string;
  noindex?: boolean;
}

function setMeta(attribute: 'name' | 'property', key: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

/** Keep title, description, canonical, Open Graph and robots tags in sync per route. */
export function applySeo({ title, description, path, noindex = false }: SeoInput): void {
  const route = path === '/' ? '' : path.replace(/^\//, '');
  const canonical = noindex ? SITE.siteUrl : `${SITE.siteUrl}${route}`;

  document.title = title;
  setMeta('name', 'description', description);
  setMeta('name', 'robots', noindex ? 'noindex, follow' : 'index, follow');
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:url', canonical);
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);

  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.setAttribute('href', canonical);
}
