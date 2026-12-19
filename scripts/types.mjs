import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const root = resolve('dist/types');
const RELATIVE = /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\bmodule\s+)(["'])(\.{1,2}(?:\/[^"']*)?)\2/g;

for (const name of globSync('**/*.d.ts', { cwd: root })) {
  const file = join(root, name);
  const complete = (path) => {
    if (path.endsWith('.js')) return path;
    const target = join(dirname(file), path);
    if (!/(^|\/)\.{1,2}$/.test(path) && existsSync(`${target}.d.ts`)) return `${path}.js`;
    if (existsSync(join(target, 'index.d.ts'))) return `${path.replace(/\/$/, '')}/index.js`;
    throw new Error(`${file}: nothing to import at "${path}"`);
  };
  const text = readFileSync(file, 'utf8');
  writeFileSync(
    file,
    text.replace(RELATIVE, (_, lead, quote, path) => `${lead}${quote}${complete(path)}${quote}`),
  );
}
