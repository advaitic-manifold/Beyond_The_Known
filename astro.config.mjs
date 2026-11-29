// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// The GitHub Actions workflow supplies both values, so the same source works for
// a user site (https://name.github.io/) and a project site (https://name.github.io/repo/).
const site = process.env.SITE_URL || 'http://localhost:4321';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'ignore',
  compressHTML: true,
  integrations: [react()],
  vite: {
    build: {
      // Three.js is loaded on demand as its own chunk; this limit reflects that chunk.
      chunkSizeWarningLimit: 800,
    },
  },
});
