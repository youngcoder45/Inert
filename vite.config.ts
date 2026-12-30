import { copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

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

// Set VITE_BASE_PATH=/<repo>/ when deploying to a GitHub Pages project site.
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), spa404Fallback()],
});
