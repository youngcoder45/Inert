import { createRoot } from 'react-dom/client';
import { useLocation } from './router';
import HomePage from './pages/Home';
import PlaygroundPage from './pages/Playground';
import NotFoundPage from './pages/NotFound';
import './index.css';

function AppRouter() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/+$/, '') || '/';

  if (path === '/' || path === '/index.html') return <HomePage />;
  if (path === '/playground') return <PlaygroundPage />;
  return <NotFoundPage />;
}

createRoot(document.getElementById('root')!).render(<AppRouter />);
