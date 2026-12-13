import type { PlanInput, TileSpec } from '../plan/types';
import { CHOICES, DEFAULTS, SETTING_NAMES, parseSetting } from '../settings';
import type { Settings } from '../settings';
import type { WallOptions } from './contract';
import { readTile } from './tiles';
import type { TileProblem } from './tiles';

type Told = (message: string) => void;

const orList = (words: readonly string[]) => `${words.slice(0, -1).join(', ')} or ${words.at(-1)}`;

function expected(name: keyof Settings): string {
  if (name === 'joint') return orList([...CHOICES.joint, 'a number']);
  return name in CHOICES ? orList(CHOICES[name as keyof typeof CHOICES]) : 'a number';
}

function readSettings(el: HTMLElement, css: CSSStyleDeclaration, own: WallOptions, told: Told | undefined): Settings {
  const read = (name: keyof Settings, prefix: string, raw: string | undefined) => {
    if (raw === undefined || (raw.trim() === '' && name !== 'fill')) return undefined;
    const value = parseSetting(name, raw);
    if (value === undefined) told?.(`tile-kit: the wall has ${prefix}${name}="${raw}". Expected ${expected(name)}.`);
    return value;
  };
  const out: Record<string, unknown> = {};
  for (const name of SETTING_NAMES) {
    const variable = css.getPropertyValue(`--tk-${name}`);
    out[name] =
      own[name] ??
      read(name, 'data-', el.dataset[name]) ??
      read(name, '--tk-', variable.trim() === '' ? undefined : variable) ??
      DEFAULTS[name];
  }
  return out as unknown as Settings;
}

export interface Survey {
  settings(told?: Told): Settings;
  width(settings: Settings | null): number;
  limits(): Pick<PlanInput, 'cols' | 'breaks' | 'areas'>;
  tiles(tiles: ReadonlyMap<string, HTMLElement>, report: (problem: TileProblem) => void): TileSpec[];
  windows(tiles: ReadonlyMap<string, HTMLElement>): Set<string>;
}

export function createSurvey(el: HTMLElement, own: Readonly<WallOptions>): Survey {
  return {
    settings: (told) => readSettings(el, getComputedStyle(el), own, told),
    width(settings) {
      const parent = el.parentElement;
      if (settings?.layout !== 'rail' || !parent) return el.clientWidth;
      const css = getComputedStyle(parent);
      return parent.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    },
    limits: () => ({ cols: own.cols, breaks: own.breaks, areas: own.areas }),
    tiles: (tiles, report) => Array.from(tiles.values(), (tile) => readTile(tile.dataset, own.tiles, report)),
    windows: (tiles) =>
      new Set(
        [...tiles]
          .filter(([, tile]) => getComputedStyle(tile).getPropertyValue('--tk-window').trim() === '1')
          .map(([id]) => id),
      ),
  };
}
