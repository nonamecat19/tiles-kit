import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const file = (path: string) => fileURLToPath(new URL(`../../../packages/${path}`, import.meta.url));
const CORE_CSS = file('core/css/core.css');
const EMPTY = '\0tile-kit-empty';
const THEME = '\0tile-kit-theme:';

export const alias = [
  { find: /^@tile-kit\/core$/, replacement: file('core/src/index.ts') },
  { find: /^@tile-kit\/core\/pure$/, replacement: file('core/src/pure.ts') },
  { find: /^@tile-kit\/components$/, replacement: file('components/src/index.ts') },
  { find: /^@tile-kit\/components\/css$/, replacement: file('components/css/components.css') },
  { find: /^@tile-kit\/react$/, replacement: file('react/src/index.ts') },
  { find: /^@tile-kit\/themes$/, replacement: file('themes/src/index.ts') },
];

export function tileKit(): Plugin {
  return {
    name: 'tile-kit-css',
    enforce: 'pre',
    resolveId(id) {
      if (id === '@tile-kit/core/css') return existsSync(CORE_CSS) ? { id: CORE_CSS, moduleSideEffects: true } : EMPTY;
      const theme = /^@tile-kit\/themes\/css\/([a-z]+)(\.css)?$/.exec(id);
      return theme ? { id: THEME + theme[1], moduleSideEffects: true } : undefined;
    },
    load(id) {
      if (id === EMPTY) return 'export {};';
      if (!id.startsWith(THEME)) return undefined;
      const name = id.slice(THEME.length);
      const css =
        name === 'all'
          ? 'baseCss() + Object.values(presets).map(themeToCss).join("")'
          : name === 'base'
            ? 'baseCss()'
            : `themeToCss(presets[${JSON.stringify(name)}])`;
      return `import { baseCss, presets, themeToCss } from '@tile-kit/themes';
const id = 'tile-kit-theme-${name}';
const style = document.getElementById(id) ?? document.head.appendChild(Object.assign(document.createElement('style'), { id }));
style.textContent = ${css};
if (import.meta.hot) import.meta.hot.accept();`;
    },
  };
}
