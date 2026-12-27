import { BREAKS, CHOICES, DEFAULTS } from '@tiles-kit/core';
import type { Settings } from '@tiles-kit/core';

type Control =
  | { type: 'range'; min: number; max: number; step: number }
  | { type: 'select' | 'inline-radio' }
  | { type: 'boolean' }
  | { type: 'object' }
  | { type: 'text' };

export interface ArgDoc {
  name?: string;
  description: string;
  control: Control;
  options?: readonly (string | number)[];
  if?: { arg: string; eq: unknown };
  table: {
    category: string;
    type: { summary: string; detail?: string };
    defaultValue?: { summary: string };
  };
}

export const show = (value: unknown): string => (typeof value === 'string' ? value : JSON.stringify(value));

export function range(
  category: string,
  description: string,
  [min, max, step]: readonly [number, number, number],
  fallback?: number,
  unit = '',
): ArgDoc {
  const table: ArgDoc['table'] = {
    category,
    type: { summary: 'number', detail: `${min}…${max}${unit && ` ${unit}`}` },
  };
  if (fallback !== undefined) table.defaultValue = { summary: `${fallback}${unit && ` ${unit}`}` };
  return { description, control: { type: 'range', min, max, step }, table };
}

export function choice<T extends string | number>(
  category: string,
  description: string,
  options: readonly T[],
  fallback?: T,
  type?: string,
): ArgDoc {
  const table: ArgDoc['table'] = { category, type: { summary: type ?? options.map(show).join(' | ') } };
  if (fallback !== undefined) table.defaultValue = { summary: show(fallback) };
  return { description, control: { type: options.length > 4 ? 'select' : 'inline-radio' }, options, table };
}

export function flag(category: string, description: string, fallback?: boolean): ArgDoc {
  const table: ArgDoc['table'] = { category, type: { summary: 'boolean' } };
  if (fallback !== undefined) table.defaultValue = { summary: String(fallback) };
  return { description, control: { type: 'boolean' }, table };
}

export function object(category: string, description: string, type: string, fallback?: string): ArgDoc {
  const table: ArgDoc['table'] = { category, type: { summary: type } };
  if (fallback !== undefined) table.defaultValue = { summary: fallback };
  return { description, control: { type: 'object' }, table };
}

const SHAPE = 'Shape';
const NEST = 'Nesting';
const LAYOUT = 'Layout';
const MOTION = 'Motion';

export const LIMITS = {
  gap: [0, 40, 1],
  r: [0, 80, 1],
  inset: [0, 40, 1],
  aspect: [0.4, 2, 0.05],
  cell: [0, 200, 2],
  rows: [1, 8, 1],
  stiff: [40, 600, 5],
  damp: [0.2, 1.5, 0.01],
  stretch: [0, 1, 0.05],
  stagger: [0, 80, 1],
  quant: [0, 24, 1],
  tilt: [0, 12, 0.5],
  ring: [0, 6, 0.5],
} as const satisfies Partial<Record<keyof Settings, readonly [number, number, number]>>;

const limited = (category: string, key: keyof typeof LIMITS, description: string, unit?: string) =>
  range(category, description, LIMITS[key], DEFAULTS[key], unit);
const only = (doc: ArgDoc, arg: keyof Settings, eq: unknown): ArgDoc => ({ ...doc, if: { arg, eq } });

export const settingArgTypes: Record<keyof Settings, ArgDoc> = {
  gap: limited(SHAPE, 'gap', 'Distance between tiles. The seam around a cut has the same width.', 'px'),
  r: limited(SHAPE, 'r', 'Radius of the outer corners. At most half a cell.', 'px'),
  corner: choice(SHAPE, 'Corner style: an arc, a smooth curve or a bevel.', CHOICES.corner, DEFAULTS.corner),
  joint: choice<string | number>(
    SHAPE,
    'Radius of the corners that touch neighbors. `equal` takes `r`, `gap` takes the seam width, a number sets the radius in pixels.',
    [...CHOICES.joint, 0, 4, 8, 16],
    DEFAULTS.joint,
    "'equal' | 'gap' | number",
  ),
  ring: limited(SHAPE, 'ring', 'Thickness of the tile rim. Zero turns its outline off.', 'px'),
  nest: choice(
    NEST,
    'Where a guest tile sits: in the cut of its host, on top of the host with an inset, or on its own.',
    CHOICES.nest,
    DEFAULTS.nest,
  ),
  inset: only(
    limited(NEST, 'inset', 'Distance from the guest to the edge of its host. Applies to `nest: inset`.', 'px'),
    'nest',
    'inset',
  ),
  seat: only(
    choice(
      NEST,
      'Guest radius for `nest: inset`: a shared center with the host or a semicircle.',
      CHOICES.seat,
      DEFAULTS.seat,
    ),
    'nest',
    'inset',
  ),
  layout: choice(LAYOUT, 'How tiles are placed into cells.', CHOICES.layout, DEFAULTS.layout),
  fill: flag(LAYOUT, 'Stretches tiles right and down into free cells. Does not apply to `rail`.', DEFAULTS.fill),
  aspect: limited(LAYOUT, 'aspect', 'Cell height divided by its width.'),
  cell: only(limited(LAYOUT, 'cell', 'Cell width for `rail`. Zero means 60 px.', 'px'), 'layout', 'rail'),
  rows: only(limited(LAYOUT, 'rows', 'Number of rows for `rail`.'), 'layout', 'rail'),
  stiff: limited(MOTION, 'stiff', 'Spring stiffness. A larger number gives faster motion.'),
  damp: limited(MOTION, 'damp', 'Damping. Below 1 it oscillates, from 1 up it does not.'),
  stretch: limited(MOTION, 'stretch', 'How far the leading edge of a tile runs ahead of the trailing one.'),
  stagger: limited(MOTION, 'stagger', 'Start delay per cell from the top left corner.', 'ms'),
  travel: choice(
    MOTION,
    'Travel over a long distance: glide, shrink while moving, or fold and reappear in the new place.',
    CHOICES.travel,
    DEFAULTS.travel,
  ),
  quant: limited(MOTION, 'quant', 'Step the edges are rounded to while moving. Zero turns rounding off.', 'px'),
  tilt: limited(MOTION, 'tilt', 'Largest tilt of a tile under the pointer.', '°'),
};

export const settingArgs: Settings = { ...DEFAULTS };

export const optionArgTypes = {
  cols: range(
    LAYOUT,
    'Fixed number of columns. Without it `columnsFor` picks the columns from the wall width.',
    [1, 24, 1],
  ),
  breaks: object(LAYOUT, 'Breakpoints: how many columns from which width.', 'Record<number, number>', show(BREAKS)),
  areas: object(
    LAYOUT,
    'Plans for `layout: areas`. The key is the number of columns. A row is an array of tile or area names, `null` is an empty cell.',
    'Record<number, (string | null)[][]>',
  ),
  tiles: object(
    LAYOUT,
    'Sizes and cuts by tile id. A field that is set here is used instead of the attribute.',
    '{ [id]: { size, sizePlain, cut } }',
  ),
};

export const wallArgTypes = { ...settingArgTypes, ...optionArgTypes };

export function pickArgTypes<K extends keyof typeof wallArgTypes>(...keys: K[]): Pick<typeof wallArgTypes, K> {
  return Object.fromEntries(keys.map((key) => [key, wallArgTypes[key]])) as Pick<typeof wallArgTypes, K>;
}
