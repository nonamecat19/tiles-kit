import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const ENTRIES = {
  engine: { entry: 'src/index.ts', file: 'index.js', banner: '' },
  worklet: { entry: 'src/worklet.ts', file: 'worklet.js', banner: "'worklet';" },
  components: { entry: 'src/components/index.ts', file: 'components.js', banner: "'use client';" },
};

export default defineConfig(({ mode }) => {
  const { entry, file, banner } = ENTRIES[mode as keyof typeof ENTRIES] ?? ENTRIES.engine;
  const engine = entry === ENTRIES.engine.entry;
  return {
    resolve: {
      alias: [
        {
          find: /^@tile-kit\/themes$/,
          replacement: fileURLToPath(new URL('../themes/src/index.ts', import.meta.url)),
        },
      ].filter(() => mode === 'test'),
    },
    test: { include: ['test/*.test.ts', 'test/components/*.test.{ts,tsx}'], maxWorkers: 3, testTimeout: 20000 },
    build: {
      target: 'es2022',
      minify: false,
      emptyOutDir: engine,
      lib: { entry, formats: ['es' as const], fileName: () => file },
      rolldownOptions: {
        external: [/^@tile-kit\/themes$/, /^react($|\/)/, /^react-native($|\/)/, /^react-native-svg$/],
        output: banner ? { banner } : {},
      },
    },
  };
});
