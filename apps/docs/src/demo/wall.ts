import { scene, wall } from '@tiles-kit/core';
import type { Tiles, Wall, WallOptions } from '@tiles-kit/core';
import { isThemeName, presets } from '@tiles-kit/themes';
import type { Mode } from '@tiles-kit/themes';
import { uid } from '../ui/index.ts';
import './demo.css';
import { backScene, windowsScene } from './scenes.ts';
import { DEMO_TILES, PAUSE, PLAY, WAVE_LENGTH, WAVE_START, demoTiles } from './tiles.ts';
import type { DemoTile, DemoTileId } from './tiles.ts';

export type Scenery = 'none' | 'windows' | 'back';
export type Frame = 'page' | 'small' | 'none';

export interface DemoWallOptions {
  theme?: string;
  themeLabel?: string;
  mode?: Mode;
  tiles?: readonly DemoTileId[];
  windows?: readonly DemoTileId[];
  scenery?: Scenery;
  frame?: Frame;
  volume?: number;
  playing?: boolean;
  running?: boolean;
  wall?: WallOptions;
  onTheme?: (name: string, step: 1 | -1) => void;
  onMode?: (mode: Mode) => void;
  onVolume?: (volume: number) => void;
}

export interface Demo {
  readonly wall: Wall;
  readonly theme: string;
  readonly mode: Mode;
  setTheme(name: string, label?: string): void;
  setMode(mode: Mode): void;
  setPlaying(on: boolean): void;
  destroy(): void;
}

export type DemoWallElement = HTMLDivElement & { readonly demo: Demo };

export const themeLabel = (name: string): string => (isThemeName(name) ? presets[name].label : undefined) ?? name;

function tileMarkup(
  tile: DemoTile,
  shown: ReadonlySet<DemoTileId>,
  all: readonly DemoTile[],
  windows: ReadonlySet<DemoTileId>,
): string {
  const hasGuest = all.some((t) => t.slot === tile.id && shown.has(t.id));
  const attributes = [
    `data-tile="${tile.id}"`,
    `data-label="${tile.label}"`,
    `data-tone="${tile.tone}"`,
    tile.cut && hasGuest ? `data-cut="${tile.cut.corner}" data-cut-w="${tile.cut.w}" data-cut-h="${tile.cut.h}"` : '',
    tile.slot && shown.has(tile.slot) ? `data-slot="${tile.slot}"` : '',
    windows.has(tile.id) ? 'data-mat="window"' : '',
  ];
  return `<div ${attributes.filter(Boolean).join(' ')}>${tile.content}</div>`;
}

const sizesOf = (tiles: readonly DemoTile[]): Tiles<DemoTileId> =>
  Object.fromEntries(tiles.map(({ id, size, plain }) => [id, { size, sizePlain: plain }]));

export function demoWall(options: DemoWallOptions = {}): DemoWallElement {
  const names = Object.keys(presets);
  const scenery = options.scenery ?? 'none';
  const shown = new Set(options.tiles ?? DEMO_TILES);
  const windows = new Set<DemoTileId>(scenery === 'windows' ? (options.windows ?? ['clock', 'build']) : []);
  const volume = options.volume ?? 64;
  let theme = options.theme ?? 'masonry';
  let mode: Mode = options.mode ?? 'light';
  let playing = options.playing ?? true;
  let position = WAVE_START;
  let timer: ReturnType<typeof setInterval> | undefined;

  const root = document.createElement('div');
  root.className = 'kd';
  root.dataset['theme'] = theme;
  root.dataset['mode'] = mode;
  root.dataset['scenery'] = scenery;
  root.dataset['frame'] = options.frame ?? 'page';
  root.style.setProperty('--vol', String(volume));
  if (options.volume !== undefined) root.dataset['hue'] = '';
  const tiles = demoTiles({ themeLabel: options.themeLabel ?? themeLabel(theme), dark: mode === 'dark', volume });
  root.innerHTML = `${scenery === 'back' ? backScene() : ''}<div data-wall>${windowsScene(uid('kd'))}${tiles
    .filter((t) => shown.has(t.id))
    .map((t) => tileMarkup(t, shown, tiles, windows))
    .join('')}</div>`;

  const find = <T extends Element>(selector: string) => root.querySelector<T>(selector);
  const engine = wall(find<HTMLElement>('[data-wall]')!, { ...options.wall, tiles: sizesOf(tiles) });
  const parallax = scene(root);

  const setTheme = (name: string, label = themeLabel(name)) => {
    theme = name;
    root.dataset['theme'] = name;
    const out = find('[data-out="theme"]');
    if (out) out.textContent = label;
  };
  const setMode = (next: Mode) => {
    mode = next;
    root.dataset['mode'] = next;
    find('[data-do="mode"]')?.setAttribute('aria-pressed', String(next === 'dark'));
  };
  const askTheme = (by: 1 | -1) => {
    const at = names.indexOf(theme);
    const next = names[(Math.max(at, 0) + by + names.length) % names.length]!;
    if (options.onTheme) options.onTheme(next, by);
    else setTheme(next);
  };
  const askMode = () => {
    const next: Mode = mode === 'dark' ? 'light' : 'dark';
    if (options.onMode) options.onMode(next);
    else setMode(next);
  };
  const paintWave = () =>
    root.querySelectorAll('.wv i').forEach((bar, i) => bar.classList.toggle('past', i < position));
  const setPlaying = (on: boolean) => {
    playing = on;
    clearInterval(timer);
    const button = find('[data-do="play"]');
    button?.setAttribute('aria-label', on ? 'Pause' : 'Play');
    button?.querySelector('path')?.setAttribute('d', on ? PAUSE : PLAY);
    if (on && (options.running ?? true) && find('.wv')) {
      timer = setInterval(() => {
        position = (position + 1) % (WAVE_LENGTH + 1);
        paintWave();
      }, 1000);
    }
  };
  const toggleEdit = (button: Element) => {
    engine.edit(!engine.editing);
    button.setAttribute('aria-pressed', String(engine.editing));
    button.textContent = engine.editing ? 'Done' : 'Edit wall';
  };

  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-do],[data-task]');
    if (!button) return;
    if (button.matches('[data-task]'))
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
    const action = button.dataset['do'];
    if (action === 'prev') askTheme(-1);
    if (action === 'next') askTheme(1);
    if (action === 'mode') askMode();
    if (action === 'play') setPlaying(!playing);
    if (action === 'edit') toggleEdit(button);
  });
  root.addEventListener('input', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.dataset['do'] !== 'volume') return;
    input.style.setProperty('--v', `${input.value}%`);
    root.style.setProperty('--vol', input.value);
    root.dataset['hue'] = '';
    find('[data-out="volume"]')!.textContent = input.value;
    options.onVolume?.(Number(input.value));
  });
  setPlaying(playing);

  const demo: Demo = {
    wall: engine,
    get theme() {
      return theme;
    },
    get mode() {
      return mode;
    },
    setTheme,
    setMode,
    setPlaying,
    destroy() {
      clearInterval(timer);
      parallax.destroy();
      engine.destroy();
    },
  };
  return Object.assign(root, { demo });
}
