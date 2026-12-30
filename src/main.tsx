import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { useLocation } from './router';
import HomePage from './pages/Home';
import './index.css';

// The landing page ships in the entry chunk; the studio and 404 split out so
// first paint on the homepage stays light.
const PlaygroundPage = lazy(() => import('./pages/Playground'));
const NotFoundPage = lazy(() => import('./pages/NotFound'));

function RouteFallback() {
  return (
    <div className="grid min-h-screen place-items-center bg-ground" role="status" aria-live="polite">
      <span className="text-sm text-faint">Loading…</span>
    </div>
  );
}

function AppRouter() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, '') || '/';

  let page;
  if (path === '/' || path === '/index.html') page = <HomePage />;
  else if (path === '/playground') page = <PlaygroundPage />;
  else page = <NotFoundPage />;

  return <Suspense fallback={<RouteFallback />}>{page}</Suspense>;
}

createRoot(document.getElementById('root')!).render(<AppRouter />);
