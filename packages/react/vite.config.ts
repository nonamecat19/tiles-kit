import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const source = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));

export default defineConfig(({ mode }) => ({
  resolve: {
    alias: [
      { find: /^@tile-kit\/binding$/, replacement: source('binding/src/index.ts') },
      { find: /^@tile-kit\/core$/, replacement: source('core/src/index.ts') },
      { find: /^@tile-kit\/core\/engine$/, replacement: source('core/src/engine.ts') },
      { find: /^@tile-kit\/components$/, replacement: source('components/src/index.ts') },
      { find: /^@tile-kit\/themes$/, replacement: source('themes/src/index.ts') },
    ].filter(() => mode === 'test'),
  },
  test: { include: ['test/*.test.{ts,tsx}'], maxWorkers: 4, testTimeout: 30000 },
  build: {
    target: 'es2022',
    lib: { entry: { index: 'src/index.ts', client: 'src/client.ts' }, formats: ['es' as const] },
    rolldownOptions: {
      external: [/^@tile-kit\//, /^react($|\/|-dom)/],
      preserveEntrySignatures: 'allow-extension' as const,
      output: {
        entryFileNames: '[name].js',
        banner: (chunk: { name: string }) => (chunk.name === 'client' ? "'use client';" : ''),
      },
    },
  },
}));
