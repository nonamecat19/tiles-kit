import { defineConfig } from 'vitest/config';

const libraries = {
  iife: { entry: 'src/index.ts', name: 'TilesKit', formats: ['iife' as const], fileName: () => 'tiles-kit.iife.js' },
  esm: { entry: { index: 'src/index.ts', engine: 'src/engine.entry.ts' }, formats: ['es' as const] },
};

export default defineConfig(({ mode }) => {
  const kind = mode === 'iife' ? 'iife' : 'esm';
  return {
    test: { include: ['test/*.test.ts'], testTimeout: 30000 },
    build: {
      target: 'es2022',
      emptyOutDir: kind === 'esm',
      lib: libraries[kind],
      rolldownOptions: kind === 'esm' ? { preserveEntrySignatures: 'allow-extension' as const } : {},
    },
  };
});
