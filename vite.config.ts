import { globSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

const root = import.meta.dirname;

// One HTML entry per page: the landing page plus every calcs/<name>/index.html.
// New calculators are picked up automatically; no need to edit this file.
const calcPages = globSync('calcs/*/index.html', { cwd: root });
const input: Record<string, string> = {
  main: resolve(root, 'index.html'),
  ...Object.fromEntries(
    calcPages.map((page) => [`calcs/${dirname(page).split(/[/\\]/).pop()}`, resolve(root, page)]),
  ),
};

export default defineConfig({
  // Served from https://grahmification.github.io/toolbox/
  base: '/toolbox/',
  plugins: [svelte()],
  build: {
    rollupOptions: { input },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
