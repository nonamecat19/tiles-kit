import { assertName, varsOf } from '../css';
import { THEME_FIELDS } from './fields';
import { TONES, partsOf } from './layers';
import { pathOf, resolveWith } from '../resolve';
import type { Mode, ThemeDefinition, ThemeLayer, ThemePlace } from './types';

export interface ThemeProblem {
  readonly mode: Mode;
  readonly place: ThemePlace;
  readonly path: string;
  readonly token: string | null;
  readonly message: string;
}

const PATHS = THEME_FIELDS.map(({ path }) => path);
const isGroup = (path: string) => PATHS.some((known) => known.startsWith(`${path}.`));
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function strangers(tree: unknown, allowed: (path: string) => boolean, path = ''): string[] {
  if (!isObject(tree)) return [];
  return Object.entries(tree).flatMap(([key, value]) => {
    const at = path + key;
    if (at === 'vars' || PATHS.includes(at)) return allowed(at) ? [] : [at];
    if (isGroup(at) && allowed(at))
      return isObject(value) || value === undefined ? strangers(value, allowed, `${at}.`) : [at];
    return [at];
  });
}
const isRoot = (path: string) => /^(wall|page|type)(\.|$)/.test(path);

function unknownFields(layer: ThemeLayer, mode: Mode, top: readonly string[]): [ThemePlace, string][] {
  const { common, tile, tones, guest, guestTones, ...rest } = layer as ThemeLayer & Record<string, unknown>;
  const roots = Object.fromEntries(Object.entries(rest).filter(([key]) => !top.includes(key)));
  const look = (place: ThemePlace, name: string, value: unknown): [ThemePlace, string][] =>
    value === undefined || isObject(value)
      ? strangers(value, (path) => !isRoot(path)).map((path) => [place, path])
      : [[place, name]];
  const toned = (kind: 'tones' | 'guestTones', value: unknown): [ThemePlace, string][] =>
    Object.entries(value ?? {}).flatMap(([tone, one]): [ThemePlace, string][] => {
      const known = TONES.find((name) => name === tone);
      return known
        ? look({ kind, mode, tone: known }, `${kind}.${tone}`, one)
        : [[{ kind: 'root', mode }, `${kind}.${tone}`]];
    });
  return [
    ...strangers(roots, isRoot).map((path): [ThemePlace, string] => [{ kind: 'root', mode }, path]),
    ...look({ kind: 'root', mode }, 'common', common),
    ...look({ kind: 'tile', mode }, 'tile', tile),
    ...toned('tones', tones),
    ...look({ kind: 'guest', mode }, 'guest', guest),
    ...toned('guestTones', guestTones),
  ];
}

export function checkTheme(theme: ThemeDefinition): ThemeProblem[] {
  assertName(theme);
  const found = new Map<string, ThemeProblem>();
  const broken = new Set<string>();
  const spot = (place: ThemePlace, token: string) => JSON.stringify([place, token]);
  const add = (place: ThemePlace, path: string, token: string | null, message: string) => {
    if (message === 'must be set' && [...found.values()].some((one) => one.token === token)) return;
    const key = JSON.stringify([place.mode, token ?? path, message]);
    if (!found.has(key)) found.set(key, { mode: place.mode, place, path, token, message });
  };
  for (const mode of ['light', 'dark'] as const) {
    const layer = mode === 'light' ? theme : theme.dark;
    if (layer) {
      for (const [place, path] of unknownFields(layer, mode, mode === 'light' ? ['name', 'label', 'dark'] : []))
        add(place, path, null, 'is not a field of a theme');
      for (const part of partsOf(layer, mode))
        varsOf(part, (path, token, message) => {
          broken.add(spot(part.place, token));
          add(part.place, path, token, message);
        });
    }
    resolveWith(theme, mode, (place, token, message) => {
      if (!broken.has(spot(place, token))) add(place, pathOf(token), token, message);
    });
  }
  return [...found.values()];
}
