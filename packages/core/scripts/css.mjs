import { copyFileSync, writeFileSync } from 'node:fs';

copyFileSync(new URL('../css/core.css', import.meta.url), new URL('../dist/core.css', import.meta.url));
writeFileSync(new URL('../dist/css.d.ts', import.meta.url), 'export {};\n');
