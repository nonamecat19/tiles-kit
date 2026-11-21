import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['test/*.test.ts'] },
  build: { target: 'es2022', lib: { entry: 'src/index.ts', formats: ['es'], fileName: () => 'index.js' } },
});
