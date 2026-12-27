import { defineConfig } from 'vitest/config';
import { alias } from './.storybook/tiles-kit.ts';

export default defineConfig({
  resolve: { alias },
  test: { include: ['src/**/*.test.ts'] },
});
