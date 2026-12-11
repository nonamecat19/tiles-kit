import { mkdirSync, writeFileSync } from 'node:fs';
import { baseCss, presets, resolveTheme, themeToCss } from '../dist/index.js';

const dist = new URL('../dist/', import.meta.url);
mkdirSync(new URL('css/', dist), { recursive: true });
mkdirSync(new URL('json/', dist), { recursive: true });
const base = baseCss();
writeFileSync(new URL('css/base.css', dist), base);
let all = base;
for (const [name, preset] of Object.entries(presets)) {
  const css = themeToCss(preset);
  all += css;
  writeFileSync(new URL(`css/${name}.css`, dist), css);
  writeFileSync(
    new URL(`json/${name}.json`, dist),
    JSON.stringify({ preset, light: resolveTheme(preset, 'light'), dark: resolveTheme(preset, 'dark') }),
  );
}
writeFileSync(new URL('css/all.css', dist), all);
writeFileSync(new URL('css.d.ts', dist), 'export {};\n');
