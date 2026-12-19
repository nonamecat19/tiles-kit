import { mkdirSync, writeFileSync } from 'node:fs';
import { baseCss, presets, resolveTheme, themeToCss } from '../dist/index.js';

const dist = new URL('../dist/', import.meta.url);
mkdirSync(new URL('css/', dist), { recursive: true });
mkdirSync(new URL('json/', dist), { recursive: true });
const base = baseCss();
writeFileSync(new URL('css/base.css', dist), base);
let all = base;
for (const [name, theme] of Object.entries(presets)) {
  const css = themeToCss(theme);
  all += css;
  writeFileSync(new URL(`css/${name}.css`, dist), base + css);
  writeFileSync(
    new URL(`json/${name}.json`, dist),
    JSON.stringify({ theme, light: resolveTheme(theme, 'light'), dark: resolveTheme(theme, 'dark') }),
  );
}
writeFileSync(new URL('css/all.css', dist), all);
writeFileSync(new URL('css.d.ts', dist), 'export {};\n');
writeFileSync(
  new URL('json.d.ts', dist),
  `import type { ResolvedTheme, ThemeDefinition } from './types/index.js';
declare const data: { theme: ThemeDefinition; light: ResolvedTheme; dark: ResolvedTheme };
export default data;
`,
);
