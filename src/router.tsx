import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react';

const NAV_EVENT = 'cp:navigate';
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export interface AppLocation {
  pathname: string;
  search: string;
  hash: string;
}

/** Prefix an app-relative path with the deploy base (empty at the site root). */
export function withBase(to: string): string {
  if (!BASE || !to.startsWith('/') || to.startsWith('//')) return to;
  return to === '/' ? `${BASE}/` : `${BASE}${to}`;
}

function stripBase(pathname: string): string {
  if (BASE && (pathname === BASE || pathname.startsWith(`${BASE}/`))) {
    return pathname.slice(BASE.length) || '/';
  }
  return pathname;
}

function readLocation(): AppLocation {
  return {
    pathname: stripBase(window.location.pathname),
    search: window.location.search,
    hash: window.location.hash,
  };
}

export function navigate(to: string, options: { replace?: boolean } = {}): void {
  const target = withBase(to);
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (target === current) {
    window.scrollTo(0, 0);
    return;
  }
  const method = options.replace ? 'replaceState' : 'pushState';
  window.history[method](null, '', target);
  window.dispatchEvent(new Event(NAV_EVENT));
  if (to.includes('#')) {
    const id = to.slice(to.indexOf('#') + 1);
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 0);
  } else {
    window.scrollTo(0, 0);
  }
}

export function useLocation(): AppLocation {
  const [location, setLocation] = useState<AppLocation>(() => readLocation());

  useEffect(() => {
    const sync = () => setLocation(readLocation());
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
      window.removeEventListener(NAV_EVENT, sync);
    };
  }, []);

  return location;
}

interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
}

/** Internal link that keeps browser semantics and uses the History API for app routes. */
export function Link({ to, onClick, children, ...rest }: LinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      !to.startsWith('/') ||
      to.startsWith('//')
    ) {
      return;
    }
    event.preventDefault();
    navigate(to);
  };

  return (
    <a href={withBase(to)} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
