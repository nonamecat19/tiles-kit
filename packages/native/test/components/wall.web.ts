import { presets } from '@tiles-kit/themes';
import type { ThemeName } from '@tiles-kit/themes';
import { wall } from '../../../core/src/index';
import type { WallOptions } from '../../../core/src/index';
import { applyTheme } from '../../../themes/src/dom';
import type { SceneOptions } from './harness';
import { BOARD, WIDTH } from './wall.specs';

const TONES = ['a', 'b', 'c', 'd'];

function show(name: string, { theme = 'masonry', mode = 'light' }: SceneOptions) {
  const app = document.getElementById('app')!;
  applyTheme(app, { theme: presets[theme as ThemeName], mode: mode === 'dark' ? 'dark' : 'light', page: true });
  const el = document.createElement('div');
  el.style.width = `${WIDTH}px`;
  el.innerHTML = BOARD.map(
    ({ id, slot }, i) =>
      `<div data-tile="${id}" data-tone="${TONES[i % 4]}" ${slot ? `data-slot="${slot}"` : ''} data-testid="tile-${id}"><div data-in>${id}</div></div>`,
  ).join('');
  app.append(el);
  const options = { ...(JSON.parse(name) as WallOptions), tiles: Object.fromEntries(BOARD.map((s) => [s.id, s])) };
  Object.assign(window, { stage: wall(el, options) });
}

Object.assign(window, { show });
