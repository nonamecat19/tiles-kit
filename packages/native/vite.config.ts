import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const ENTRIES = {
  engine: { entry: 'src/index.ts', file: 'index.js', banner: '' },
  worklet: { entry: 'src/worklet.ts', file: 'worklet.js', banner: "'worklet';" },
  components: { entry: 'src/components/index.ts', file: 'components.js', banner: "'use client';" },
};

const BROWSERS = (process.env['TILES_KIT_BROWSERS'] ?? 'chromium,firefox').split(',');
const SCENES = 'test/components/*.test.ts';
const PLAIN = ['dates', 'flight', 'scale', 'slices', 'theme'].map((name) => `test/components/${name}.test.ts`);
const DEVICES = 'test/components/wall.device.test.ts';

const projects = [
  { extends: true as const, test: { name: 'plain', include: ['test/*.test.ts', ...PLAIN] } },
  ...BROWSERS.map((name) => ({
    extends: true as const,
    test: {
      name,
      include: [SCENES],
      exclude: name === 'chromium' ? PLAIN : [...PLAIN, DEVICES],
      env: { TILES_KIT_BROWSERS: name },
    },
  })),
];

export default defineConfig(({ mode }) => {
  const { entry, file, banner } = ENTRIES[mode as keyof typeof ENTRIES] ?? ENTRIES.engine;
  const engine = entry === ENTRIES.engine.entry;
  return {
    resolve: {
      alias: [
        {
          find: /^@tiles-kit\/themes$/,
          replacement: fileURLToPath(new URL('../themes/src/index.ts', import.meta.url)),
        },
      ].filter(() => mode === 'test'),
    },
    test: { projects, maxWorkers: 6, maxConcurrency: 4, testTimeout: 20000 },
    build: {
      target: 'es2022',
      minify: false,
      emptyOutDir: engine,
      lib: { entry, formats: ['es' as const], fileName: () => file },
      rolldownOptions: {
        external: [/^@tiles-kit\/themes$/, /^react($|\/)/, /^react-native($|\/)/, /^react-native-svg$/],
        output: banner ? { banner } : {},
      },
    },
  };
});
