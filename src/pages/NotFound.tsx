import { useEffect } from 'react';
import { Link, withBase } from '../router';
import { SITE } from '../config/site';
import BackgroundField from '../components/BackgroundField';
import BrandMark from '../components/BrandMark';
import { applySeo } from '../utils/seo';

const OUTLINE_BUTTON =
  'inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] border border-line-strong bg-transparent px-5 text-[15px] font-medium leading-none text-ink transition-colors duration-150 hover:border-ink hover:bg-surface active:bg-ground';

export default function NotFoundPage() {
  useEffect(() => {
    applySeo({
      title: SITE.notFoundTitle,
      description: SITE.notFoundDescription,
      path: '/404.html',
      noindex: true,
    });
  }, []);

  return (
    <div className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-stage">
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <BackgroundField className="absolute inset-0 h-full w-full opacity-80" />
      <div className="hero-scrim pointer-events-none absolute inset-0" aria-hidden="true" />

      <header className="relative z-10">
        <div className="site-container flex h-20 items-center justify-between gap-4">
          <Link to="/" className="flex min-w-0 items-center gap-3 rounded-xl text-ink" aria-label="Inert home">
            <BrandMark />
            <span className="text-[15px] font-semibold">Inert</span>
            <span className="hidden border-l border-line pl-3 text-xs text-faint sm:inline">CSS Physics Playground</span>
          </Link>
          <Link to="/playground" className="btn btn-sm">
            Open playground
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center">
        <div className="site-container w-full pb-20 pt-10 sm:pb-28">
          <div className="max-w-[680px]">
            <p className="notfound-code" aria-label="Error 404">
              404
            </p>
            <h1 className="notfound-title mt-4">This card sprang off the stage.</h1>
            <p className="mt-5 max-w-[42ch] text-base leading-relaxed text-muted sm:text-lg">
              The page you asked for does not exist. Head home, or open the playground and drag something bouncy.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/" className="btn btn-primary btn-lg w-full sm:w-auto">
                Back home
              </Link>
              <Link to="/playground" className={`${OUTLINE_BUTTON} w-full sm:w-auto`}>
                Try Playground
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10">
        <div className="site-container flex flex-wrap items-center justify-between gap-3 border-t border-line py-5 text-xs text-faint">
          <span>Inert, the CSS Physics Playground</span>
          <a href={withBase('/sitemap.xml')} className="nav-link px-0">
            Sitemap
          </a>
        </div>
      </footer>
    </div>
  );
}
