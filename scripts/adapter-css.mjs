import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const { resolve: find } = createRequire(resolve('package.json'));
const read = (name) => {
  const file = find(`@tiles-kit/${name}/css`);
  if (existsSync(file)) return readFileSync(file, 'utf8');
  throw new Error(`tiles-kit: @tiles-kit/${name} is not built. Run pnpm --filter @tiles-kit/${name} build first.`);
};

writeFileSync(`dist/${process.argv[2]}.css`, read('core') + read('components'));
writeFileSync('dist/css.d.ts', 'export {};\n');
