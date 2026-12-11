import { BASE } from './defaults';
import type { Layer, Preset, Tone, Vars } from './types';

const rule = (selector: string, vars: Vars | undefined): string =>
  vars && Object.keys(vars).length
    ? `${selector}{${Object.entries(vars)
        .map(([k, v]) => `${k}:${v}`)
        .join(';')}}\n`
    : '';

function layer(root: string, l: Layer): string {
  let out = rule(root, l.vars) + rule(`${root} :where([data-tile],[data-tk])`, l.tile);
  for (const tone of Object.keys(l.tones ?? {}) as Tone[])
    out += rule(`${root} :where([data-tone="${tone}"])`, l.tones![tone]);
  out += rule(`${root} :where([data-slot])`, l.guest);
  for (const tone of Object.keys(l.guestTones ?? {}) as Tone[])
    out += rule(`${root} :where([data-slot][data-tone="${tone}"])`, l.guestTones![tone]);
  return out;
}

export function themeToCss(preset: Preset): string {
  if (!/^[a-z0-9_-]+$/i.test(preset.name))
    throw new Error(`tiles-kit: theme name "${preset.name}" must use letters, digits, "-" or "_"`);
  const root = `[data-theme="${preset.name}"]`;
  return layer(root, preset) + (preset.dark ? layer(`${root}:where([data-mode="dark"])`, preset.dark) : '');
}

const RETURNING = [
  'ink',
  'mu',
  'on',
  'hot',
  'onhot',
  'num-ink',
  'body-alt',
  'tint',
  'plate',
  'field',
  'field-ink',
  'field-shadow',
  'button-on',
  'button-onhot',
  'bar',
  'bar-hot',
  'bar-shadow',
];

const vars = (entry: (name: string) => [string, string]): Vars => Object.fromEntries(RETURNING.map(entry)) as Vars;

export const baseCss = (): string =>
  rule(':where([data-theme])', { ...BASE, ...vars((n) => [`--tk-root-${n}`, `var(--tk-${n})`]) }) +
  rule(
    ':where([data-theme] [data-tone] [data-tone])',
    vars((n) => [`--tk-${n}`, `var(--tk-root-${n})`]),
  );
