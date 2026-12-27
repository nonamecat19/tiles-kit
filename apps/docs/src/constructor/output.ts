import { isThemeName, themeRules } from '@tiles-kit/themes';
import type { ThemeName, ThemeOverrides, ThemePlace } from '@tiles-kit/themes';
import { FIELDS, layerRules } from '../reference/index.ts';
import { literal } from '../ui/literal.ts';
import { overrides } from './overrides.ts';
import { build, varsAt } from './state.ts';
import type { Design } from './state.ts';

const meets = (a: ThemePlace, b: ThemePlace): boolean =>
  (a.kind === 'root') === (b.kind === 'root') && (!('tone' in a) || !('tone' in b) || a.tone === b.tone);

export function cssDiff(state: Design): string {
  const all = themeRules(build(state));
  const own = layerRules(overrides(state, state.base));
  const changed = all.map(({ place }) => {
    const names = Object.keys(varsAt(own, place));
    return { place, names: new Set(names.flatMap((name) => [name, FIELDS.get(name)?.moving ?? name])) };
  });
  const root = `[data-theme="${state.base}"]`;
  return all
    .map(({ place, selector, vars }, at) => {
      const before = changed.slice(0, at + 1).filter((one) => meets(one.place, place));
      const lines = Object.entries(vars).filter(([name]) => before.some(({ names }) => names.has(name)));
      if (!lines.length) return '';
      const scope = place.mode === 'dark' ? `${root}:where([data-mode="dark"])` : root;
      return `${scope}${selector && ` ${selector}`} {\n${lines.map(([name, value]) => `  ${name}: ${value};\n`).join('')}}\n`;
    })
    .filter(Boolean)
    .join('\n');
}

export const extendCode = (base: ThemeName, changes: ThemeOverrides): string =>
  `import { extendTheme, ${base} } from 'tiles-kit/themes';
import type { ThemeDefinition } from 'tiles-kit/themes';

export const theme: ThemeDefinition = extendTheme(${base}, ${literal(changes, { open: true })});
`;

export const tsDiff = (state: Design, name: string): string => extendCode(state.base, overrides(state, name));

export const jsonDiff = (state: Design, name: string): string => JSON.stringify(overrides(state, name), null, 2);

export const isFreeName = (name: string): boolean => /^[a-z0-9_-]+$/i.test(name) && !isThemeName(name);
