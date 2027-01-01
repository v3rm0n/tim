import { readFile } from 'node:fs/promises';
import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react(), (mode === 'test' || mode === 'puzzle-shortcuts') && {
    name: 'rapier-wasm-in-vitest',
    enforce: 'pre',
    async load(id) {
      // Vitest has no web origin for Vite's root-relative wasm asset URL.
      if (!id.endsWith('/@dimforge/rapier2d/rapier_wasm2d_bg.wasm?init')) return;
      const path = id.slice(0, -'?init'.length);
      const source = (await readFile(path)).toString('base64');
      return `export default async imports =>
        (await WebAssembly.instantiate(Buffer.from(${JSON.stringify(source)}, 'base64'), imports)).instance;`;
    },
  }],
  optimizeDeps: {
    exclude: ['@dimforge/rapier2d'],
  },
  test: {
    include: mode === 'puzzle-shortcuts' ? ['src/levels/puzzleShortcuts.scan.ts'] : configDefaults.include,
    exclude: [...configDefaults.exclude, 'browser/**'],
    server: {
      deps: { inline: ['@dimforge/rapier2d'] },
    },
  },
}));
