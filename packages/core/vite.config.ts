import { defineConfig } from 'vitest/config';

const libraries = {
  iife: { entry: 'src/index.ts', name: 'TilesKit', formats: ['iife' as const], fileName: () => 'tiles-kit.iife.js' },
  worklet: { entry: 'src/worklet.ts', formats: ['es' as const], fileName: () => 'worklet.js' },
  esm: { entry: { index: 'src/index.ts', pure: 'src/pure.ts' }, formats: ['es' as const] },
};

export default defineConfig(({ mode }) => {
  const kind = mode === 'iife' || mode === 'worklet' ? mode : 'esm';
  return {
    test: { include: ['test/*.test.ts'], testTimeout: 15000 },
    build: {
      target: 'es2022',
      emptyOutDir: kind === 'esm',
      lib: libraries[kind],
      rolldownOptions: { output: kind === 'worklet' ? { banner: "'worklet';" } : {} },
    },
  };
});
