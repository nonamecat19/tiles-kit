import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const source = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));

export default defineConfig(({ mode }) => ({
  resolve: {
    alias: [
      { find: /^@tiles-kit\/binding$/, replacement: source('binding/src/index.ts') },
      { find: /^@tiles-kit\/core$/, replacement: source('core/src/index.ts') },
      { find: /^@tiles-kit\/core\/engine$/, replacement: source('core/src/engine.ts') },
      { find: /^@tiles-kit\/components$/, replacement: source('components/src/index.ts') },
      { find: /^@tiles-kit\/themes$/, replacement: source('themes/src/index.ts') },
      { find: /^@tiles-kit\/themes\/dom$/, replacement: source('themes/src/dom.ts') },
    ].filter(() => mode === 'test'),
  },
  test: { include: ['test/*.test.ts'], maxWorkers: 4, testTimeout: 30000 },
  build: {
    target: 'es2022',
    lib: { entry: 'src/index.ts', formats: ['es' as const], fileName: () => 'index.js' },
    rolldownOptions: { external: [/^@tiles-kit\//, /^vue($|\/)/] },
  },
}));
