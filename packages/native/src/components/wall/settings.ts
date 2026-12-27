import type { ResolvedWall } from '@tiles-kit/themes';
import { isSize } from '../../layout/size';
import { CORNERS } from '../../layout/types';
import type { Areas, Corner, Cuts, Size, TileSize } from '../../layout/types';
import type { TileOptions } from '../../plan/types';
import { CHOICES, DEFAULTS } from '../../settings';
import type { Breaks, Settings } from '../../settings';
import type { Labels } from './labels';

export type WallSettings = { [K in keyof Settings]?: Settings[K] | undefined } & {
  cols?: number | undefined;
  breaks?: Breaks | undefined;
  areas?: Areas | undefined;
  labels?: Partial<Labels> | undefined;
};

type Told = (message: string) => void;

const SETTINGS = Object.keys(DEFAULTS) as (keyof Settings)[];
const NAMES: readonly (keyof WallSettings)[] = [...SETTINGS, 'cols', 'breaks', 'areas', 'labels'];
const WORDS: { readonly [K in keyof Settings]?: readonly string[] } = CHOICES;
const SIZE = '{ w, h } with whole numbers of at least 1';

const show = (value: unknown): string =>
  typeof value === 'number' ? String(value) : (JSON.stringify(value) ?? String(value));
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 1;

export function splitWall<T extends object>(props: T): [settings: WallSettings, rest: Omit<T, keyof WallSettings>] {
  const rest = { ...props } as Record<string, unknown>;
  const settings = Object.fromEntries(NAMES.map((name) => [name, rest[name]]));
  for (const name of NAMES) delete rest[name];
  return [settings, rest as Omit<T, keyof WallSettings>];
}

function isGood(name: keyof Settings, value: unknown): boolean {
  if (name === 'fill') return typeof value === 'boolean';
  if (typeof value === 'string') return WORDS[name]?.includes(value) ?? false;
  return Number.isFinite(value) && (!WORDS[name] || name === 'joint');
}

function expected(name: keyof Settings): string {
  if (name === 'fill') return 'true or false';
  const words = [...(WORDS[name] ?? []), ...(name === 'joint' ? ['a number'] : [])];
  return words.length ? `${words.slice(0, -1).join(', ')} or ${words.at(-1)}` : 'a number';
}

const wrong = (name: string, value: unknown, wanted: string) =>
  `tiles-kit: the wall has the option ${name}: ${show(value)}. Expected ${wanted}.`;

export function readSettings(own: WallSettings, theme: Partial<ResolvedWall>, told: Told): Settings {
  const read = (name: keyof Settings) => {
    const value = own[name] ?? undefined;
    if (value !== undefined && isGood(name, value)) return value;
    if (value !== undefined) told(wrong(name, value, expected(name)));
    return (theme as Partial<Settings>)[name] ?? DEFAULTS[name];
  };
  return Object.fromEntries(SETTINGS.map((name) => [name, read(name)])) as unknown as Settings;
}

export function readLimits({ cols, breaks, areas }: WallSettings, told: Told) {
  const goodCols = cols == null || isCount(cols);
  const goodBreaks =
    breaks == null ||
    (typeof breaks === 'object' &&
      !Array.isArray(breaks) &&
      Object.entries(breaks).every(([from, count]) => Number(from) >= 0 && isCount(count)));
  if (!goodCols) told(wrong('cols', cols, 'a whole number of at least 1'));
  if (!goodBreaks) told(wrong('breaks', breaks, '{ [width]: columns } with whole numbers of columns'));
  return {
    cols: goodCols ? (cols ?? undefined) : undefined,
    breaks: goodBreaks ? (breaks ?? undefined) : undefined,
    areas,
  };
}

function readSize(size: TileSize | undefined, name: string, told: Told): TileSize | undefined {
  if (size == null) return undefined;
  if (!isSize(size)) {
    told(`has ${name} ${show(size)}. Expected ${SIZE}.`);
    return undefined;
  }
  const { w, h, upTo = {} } = size as TileSize;
  const steps = Object.entries(upTo).filter(([cols, step]) => {
    const good = isCount(Number(cols)) && isSize(step);
    if (!good && step !== undefined) told(`has ${name}.upTo[${cols}] ${show(step)}. Expected ${SIZE}.`);
    return good;
  });
  return { w, h, upTo: Object.fromEntries(steps) };
}

function readCut(cut: Cuts | undefined, told: Told): Cuts | undefined {
  if (cut == null) return undefined;
  const good: { [C in Corner]?: Size } = {};
  for (const [corner, size] of Object.entries(cut)) {
    if (size === undefined) continue;
    if (CORNERS.includes(corner as Corner) && isSize(size)) good[corner as Corner] = { w: size.w, h: size.h };
    else told(`has cut.${corner} ${show(size)}. Expected tl, tr, br or bl with { w, h }.`);
  }
  return good;
}

export function readTile({ size, sizePlain, cut }: TileOptions, id: string, told: Told): TileOptions {
  const tell: Told = (text) => told(`tiles-kit: tile "${id}" ${text}`);
  return {
    size: readSize(size, 'size', tell),
    sizePlain: readSize(sizePlain, 'sizePlain', tell),
    cut: readCut(cut, tell),
  };
}
