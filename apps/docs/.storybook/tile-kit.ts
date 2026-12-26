import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const file = (path: string) => fileURLToPath(new URL(`../../../packages/${path}`, import.meta.url));
const CORE_CSS = file('core/css/core.css');
const COMPONENTS_CSS = file('components/css/components.css');
const EMPTY = '\0tile-kit-empty';
const REACT = '\0tile-kit-react';
const THEME = '\0tile-kit-theme:';

export const alias = [
  { find: /^@tile-kit\/binding$/, replacement: file('binding/src/index.ts') },
  { find: /^@tile-kit\/core$/, replacement: file('core/src/index.ts') },
  { find: /^@tile-kit\/core\/engine$/, replacement: file('core/src/engine.ts') },
  { find: /^@tile-kit\/components$/, replacement: file('components/src/index.ts') },
  { find: /^@tile-kit\/components\/css$/, replacement: COMPONENTS_CSS },
  { find: /^@tile-kit\/react$/, replacement: file('react/src/index.ts') },
  { find: /^@tile-kit\/themes$/, replacement: file('themes/src/index.ts') },
  { find: /^@tile-kit\/themes\/dom$/, replacement: file('themes/src/dom.ts') },
];

export function tileKit(): Plugin {
  return {
    name: 'tile-kit-css',
    enforce: 'pre',
    resolveId(id) {
      if (id === '@tile-kit/core/css') return existsSync(CORE_CSS) ? { id: CORE_CSS, moduleSideEffects: true } : EMPTY;
      if (id === '@tile-kit/react/css') return { id: REACT, moduleSideEffects: true };
      const theme = /^@tile-kit\/themes\/css\/([a-z]+)(\.css)?$/.exec(id);
      return theme ? { id: THEME + theme[1], moduleSideEffects: true } : undefined;
    },
    transform(code, id) {
      return /\/samples\/.*\?raw$/.test(id)
        ? { code: code.replaceAll('@tile-kit/', 'tile-kit/'), map: null }
        : undefined;
    },
    load(id) {
      if (id === EMPTY) return 'export {};';
      if (id === REACT) return `import ${JSON.stringify(CORE_CSS)};\nimport ${JSON.stringify(COMPONENTS_CSS)};`;
      if (!id.startsWith(THEME)) return undefined;
      const name = id.slice(THEME.length);
      const css =
        name === 'all'
          ? 'baseCss() + Object.values(presets).map(themeToCss).join("")'
          : name === 'base'
            ? 'baseCss()'
            : `baseCss() + themeToCss(presets[${JSON.stringify(name)}])`;
      return `import { baseCss, presets, themeToCss } from '@tile-kit/themes';
const id = 'tile-kit-theme-${name}';
const style = document.getElementById(id) ?? document.head.appendChild(Object.assign(document.createElement('style'), { id }));
style.textContent = ${css};
if (import.meta.hot) import.meta.hot.accept();`;
    },
  };
}
