import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['test/*.test.ts'], testTimeout: 30000, hookTimeout: 60000 },
  build: {
    target: 'es2022',
    lib: { entry: { index: 'src/index.ts', dom: 'src/dom.ts' }, formats: ['es'] },
    rolldownOptions: { preserveEntrySignatures: 'allow-extension', output: { entryFileNames: '[name].js' } },
  },
});
