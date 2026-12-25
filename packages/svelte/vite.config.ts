import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const source = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));

export default defineConfig(({ mode }) => ({
  plugins: [svelte()],
  resolve: {
    alias: [
      { find: /^@tile-kit\/binding$/, replacement: source('binding/src/index.ts') },
      { find: /^@tile-kit\/core$/, replacement: source('core/src/index.ts') },
      { find: /^@tile-kit\/core\/engine$/, replacement: source('core/src/engine.ts') },
      { find: /^@tile-kit\/components$/, replacement: source('components/src/index.ts') },
      { find: /^@tile-kit\/themes$/, replacement: source('themes/src/index.ts') },
      { find: /^@tile-kit\/themes\/dom$/, replacement: source('themes/src/dom.ts') },
    ].filter(() => mode === 'test'),
  },
  test: { include: ['test/*.test.ts'], maxWorkers: 4, testTimeout: 30000 },
}));
