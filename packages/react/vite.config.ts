import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const source = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));

export default defineConfig(({ mode }) => ({
  resolve: {
    alias: [
      { find: /^@tile-kit\/core$/, replacement: source('core/src/index.ts') },
      { find: /^@tile-kit\/core\/pure$/, replacement: source('core/src/pure.ts') },
      { find: /^@tile-kit\/components$/, replacement: source('components/src/index.ts') },
      { find: /^@tile-kit\/themes$/, replacement: source('themes/src/index.ts') },
    ].filter(() => mode === 'test'),
  },
  test: { include: ['test/*.test.{ts,tsx}'], maxWorkers: 4, testTimeout: 15000 },
  build: {
    target: 'es2022',
    lib: { entry: 'src/index.ts', formats: ['es' as const], fileName: () => 'index.js' },
    rolldownOptions: { external: [/^@tile-kit\//, /^react($|\/|-dom)/], output: { banner: "'use client';" } },
  },
}));
