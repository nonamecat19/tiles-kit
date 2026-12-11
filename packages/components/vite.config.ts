import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const source = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));

export default defineConfig(({ mode }) => {
  const iife = mode === 'iife';
  return {
    resolve: {
      alias: [
        { find: /^@tiles-kit\/core\/pure$/, replacement: source('core/src/pure.ts') },
        { find: /^@tiles-kit\/themes$/, replacement: source('themes/src/index.ts') },
      ].filter(() => iife || mode === 'test'),
    },
    test: { include: ['test/*.test.ts'], maxWorkers: 5, testTimeout: 15000 },
    build: {
      target: 'es2022',
      emptyOutDir: !iife,
      lib: iife
        ? {
            entry: 'src/index.ts',
            name: 'TilesKitComponents',
            formats: ['iife' as const],
            fileName: () => 'tiles-kit-components.iife.js',
          }
        : { entry: 'src/index.ts', formats: ['es' as const], fileName: () => 'index.js' },
      rolldownOptions: iife ? {} : { external: [/^@tiles-kit\//] },
    },
  };
});
