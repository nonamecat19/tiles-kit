import { defineConfig } from 'vitest/config';
import { alias } from './.storybook/tile-kit.ts';

export default defineConfig({
  resolve: { alias },
  test: { include: ['src/**/*.test.ts'] },
});
