import { isCount } from '../layout/size';
import type { PlanInput, TileSpec } from '../plan/types';
import { CHOICES, DEFAULTS, SETTING_NAMES, isSetting, parseSetting } from '../settings';
import type { Breaks, Settings } from '../settings';
import type { WallOptions } from './contract';
import { readTile, show } from './tiles';
import type { TileProblem } from './tiles';

type Told = (message: string) => void;

const orList = (words: readonly string[]) => `${words.slice(0, -1).join(', ')} or ${words.at(-1)}`;

function expected(name: keyof Settings): string {
  if (name === 'joint') return orList([...CHOICES.joint, 'a number']);
  if (name === 'fill') return 'true or false';
  return name in CHOICES ? orList(CHOICES[name as keyof typeof CHOICES]) : 'a number';
}

const wrongOption = (name: string, value: unknown, wanted: string) =>
  `tiles-kit: the wall has the option ${name}: ${show(value)}. Expected ${wanted}.`;

function readCols(cols: unknown, told: Told | undefined): number | undefined {
  if (cols === undefined || cols === null || isCount(cols)) return cols ?? undefined;
  told?.(wrongOption('cols', cols, 'a whole number of at least 1'));
  return undefined;
}

function readBreaks(breaks: unknown, told: Told | undefined): Breaks | undefined {
  if (breaks === undefined || breaks === null) return undefined;
  const good =
    typeof breaks === 'object' &&
    !Array.isArray(breaks) &&
    Object.entries(breaks).every(([from, cols]) => from.trim() !== '' && Number(from) >= 0 && isCount(cols));
  if (good) return breaks as Breaks;
  told?.(wrongOption('breaks', breaks, '{ [width]: columns } with whole numbers of columns'));
  return undefined;
}

function readSettings(el: HTMLElement, css: CSSStyleDeclaration, own: WallOptions, told: Told | undefined): Settings {
  const read = (name: keyof Settings, prefix: string, raw: string | undefined) => {
    if (raw === undefined || (raw.trim() === '' && name !== 'fill')) return undefined;
    const value = parseSetting(name, raw);
    if (value === undefined) told?.(`tiles-kit: the wall has ${prefix}${name}="${raw}". Expected ${expected(name)}.`);
    return value;
  };
  const option = (name: keyof Settings) => {
    const value = own[name] ?? undefined;
    if (value === undefined || isSetting(name, value)) return value;
    told?.(wrongOption(name, value, expected(name)));
    return undefined;
  };
  const out: Record<string, unknown> = {};
  for (const name of SETTING_NAMES) {
    const variable = css.getPropertyValue(`--tk-${name}`);
    out[name] =
      option(name) ??
      read(name, 'data-', el.dataset[name]) ??
      read(name, '--tk-', variable.trim() === '' ? undefined : variable) ??
      DEFAULTS[name];
  }
  return out as unknown as Settings;
}

export interface Survey {
  settings(told?: Told): Settings;
  width(settings: Settings | null): number;
  limits(told?: Told): Pick<PlanInput, 'cols' | 'breaks' | 'areas'>;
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
    limits: (told) => ({ cols: readCols(own.cols, told), breaks: readBreaks(own.breaks, told), areas: own.areas }),
    tiles: (tiles, report) => Array.from(tiles.values(), (tile) => readTile(tile.dataset, own.tiles, report)),
    windows: (tiles) =>
      new Set(
        [...tiles]
          .filter(([, tile]) => getComputedStyle(tile).getPropertyValue('--tk-window').trim() === '1')
          .map(([id]) => id),
      ),
  };
}
