import type { PlanInput, TileSpec } from '../engine/plan';
import { DEFAULTS } from '../engine/settings';
import type { Settings } from '../engine/settings';
import { parseAreas, parseBreaks } from '../parse';
import type { WallOptions } from './contract';

const WORDS: { [K in keyof Settings]?: readonly string[] } = {
  corner: ['round', 'squircle', 'bevel'],
  joint: ['equal', 'gap'],
  nest: ['cut', 'inset', 'plain'],
  seat: ['concentric', 'round'],
  layout: ['dense', 'flow', 'columns', 'rows', 'areas', 'rail'],
  travel: ['glide', 'lift', 'fold'],
};

export const SETTING_NAMES = Object.keys(DEFAULTS) as (keyof Settings)[];

function parse(name: keyof Settings, raw: string): Settings[keyof Settings] | undefined {
  const text = raw.trim();
  if (name === 'fill') return text !== '0' && text !== 'false';
  if (WORDS[name]?.includes(text)) return text as Settings[keyof Settings];
  if (WORDS[name] && name !== 'joint') return undefined;
  const n = parseFloat(text);
  return Number.isFinite(n) ? n : undefined;
}

function readSettings(el: HTMLElement, css: CSSStyleDeclaration, own: Partial<Settings>): Settings {
  const out: Record<string, unknown> = {};
  for (const name of SETTING_NAMES) {
    const attribute = el.dataset[name];
    const variable = css.getPropertyValue(`--tk-${name}`);
    out[name] =
      own[name] ??
      (attribute === undefined ? undefined : parse(name, attribute)) ??
      (variable.trim() === '' ? undefined : parse(name, variable)) ??
      DEFAULTS[name];
  }
  return out as unknown as Settings;
}

const readTile = (el: HTMLElement): TileSpec => ({
  id: el.dataset['tile']!,
  size: el.dataset['size'],
  sizePlain: el.dataset['sizePlain'],
  cut: el.dataset['cut'],
  slot: el.dataset['slot'],
  area: el.dataset['area'],
});

const lastParsed = <T>(parseText: (text: string) => T) => {
  let last: { text: string; value: T } | undefined;
  return (text: string | undefined): T | undefined => {
    if (!text) return undefined;
    if (last?.text !== text) last = { text, value: parseText(text) };
    return last.value;
  };
};

export interface Survey {
  settings(): Settings;
  width(settings: Settings | null): number;
  limits(): Pick<PlanInput, 'cols' | 'breaks' | 'areas'>;
  tiles(tiles: ReadonlyMap<string, HTMLElement>): TileSpec[];
  windows(tiles: ReadonlyMap<string, HTMLElement>): Set<string>;
}

export function createSurvey(el: HTMLElement, own: Readonly<WallOptions>): Survey {
  const areasOf = lastParsed(parseAreas);
  const breaksOf = lastParsed(parseBreaks);
  return {
    settings: () => readSettings(el, getComputedStyle(el), own as Partial<Settings>),
    width(settings) {
      const parent = el.parentElement;
      if (settings?.layout !== 'rail' || !parent) return el.clientWidth;
      const css = getComputedStyle(parent);
      return parent.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    },
    limits: () => ({
      cols: own.cols,
      breaks: own.breaks ?? breaksOf(el.dataset['breaks']),
      areas: own.areas ?? areasOf(el.dataset['areas']),
    }),
    tiles: (tiles) => Array.from(tiles.values(), readTile),
    windows: (tiles) =>
      new Set(
        [...tiles]
          .filter(([, tile]) => getComputedStyle(tile).getPropertyValue('--tk-window').trim() === '1')
          .map(([id]) => id),
      ),
  };
}

export function shiftPath(path: string, dx: number, dy: number): string {
  return path.replace(/([MLCA])([^MLCAZ]*)/g, (_, command: string, body: string) => {
    const n = body.trim().split(/\s+/).map(Number);
    const at = (i: number, by: number) => (n[i]! + by).toFixed(2);
    if (command === 'A') return `A${n.slice(0, 5).join(' ')} ${at(5, dx)} ${at(6, dy)}`;
    return command + n.map((_v, i) => at(i, i % 2 ? dy : dx)).join(' ');
  });
}
