import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  const worklet = mode === 'worklet';
  return {
    test: { include: ['test/*.test.ts'], testTimeout: 15000 },
    build: {
      target: 'es2022',
      minify: false,
      emptyOutDir: !worklet,
      lib: {
        entry: worklet ? 'src/worklet.ts' : 'src/index.ts',
        formats: ['es' as const],
        fileName: () => (worklet ? 'worklet.js' : 'index.js'),
      },
      rolldownOptions: { output: worklet ? { banner: "'worklet';" } : {} },
    },
  };
});
