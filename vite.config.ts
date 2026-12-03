import { globSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

// Vite's root is src/, not the repo root, so entry pages sit next to the code and URLs stay
// short: src/beam.html is served at /toolbox/beam.
const root = resolve(import.meta.dirname, 'src');

// One entry per top-level HTML file in src/: index.html (landing page) plus one per calculator.
// New calculators are picked up automatically; no need to edit this file.
const input = Object.fromEntries(
  globSync('*.html', { cwd: root }).map((page) => [basename(page, '.html'), resolve(root, page)]),
);

export default defineConfig({
  root,
  // Served from https://grahmification.github.io/toolbox/
  base: '/toolbox/',
  plugins: [svelte()],
  // Relative to root by default, which would put a node_modules/ folder inside src/.
  cacheDir: '../node_modules/.vite',
  build: {
    // Keep the output in the repo root. Vite won't clear a folder outside root without emptyOutDir.
    outDir: '../dist',
    emptyOutDir: true,
    rolldownOptions: { input },
  },
  test: {
    // Relative to root (src/).
    include: ['**/*.test.ts'],
  },
});
