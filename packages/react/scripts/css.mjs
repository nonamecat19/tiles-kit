import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const read = (name) => {
  const file = new URL(import.meta.resolve(`@tile-kit/${name}/css`));
  if (existsSync(file)) return readFileSync(file, 'utf8');
  throw new Error(`tile-kit: @tile-kit/${name} is not built. Run pnpm --filter @tile-kit/${name} build first.`);
};

writeFileSync(new URL('../dist/react.css', import.meta.url), read('core') + read('components'));
writeFileSync(new URL('../dist/css.d.ts', import.meta.url), 'export {};\n');
