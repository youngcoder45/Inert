import { copyFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Redirect "/inert" to "/inert/" in dev and preview, matching static-host behavior. */
function baseTrailingSlashRedirect(): Plugin {
  let base = '/';
  const middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const [pathname, query] = (req.url ?? '').split('?');
    if (base !== '/' && pathname === base.slice(0, -1)) {
      res.statusCode = 302;
      res.setHeader('Location', `${base}${query ? `?${query}` : ''}`);
      res.end();
      return;
    }
    next();
  };
  return {
    name: 'cp-base-trailing-slash-redirect',
    configResolved(config) {
      base = config.base;
    },
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

/**
 * Static hosts (GitHub Pages, S3, etc.) serve 404.html for unknown paths.
 * Shipping the app shell there lets the client router render the real 404 page
 * at the original URL, while dev and preview already fall back to index.html.
 */
function spa404Fallback(): Plugin {
  let outDir = 'dist';
  return {
    name: 'cp-spa-404-fallback',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      copyFileSync(resolve(outDir, 'index.html'), resolve(outDir, '404.html'));
    },
  };
}

// Inert lives at https://youngcoder45.github.io/inert/. Override VITE_BASE_PATH
// (for example VITE_BASE_PATH=/) when hosting at a domain root instead.
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/inert/',
  plugins: [react(), baseTrailingSlashRedirect(), spa404Fallback()],
});
