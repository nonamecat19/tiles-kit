import { readFileSync, writeFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`../css/${name}`, import.meta.url), 'utf8');
const css = read('components.css').replace(/@import '\.\/(.+?)';\n?/g, (_, name) => read(name));
writeFileSync(new URL('../dist/components.css', import.meta.url), css);
writeFileSync(new URL('../dist/css.d.ts', import.meta.url), 'export {};\n');
