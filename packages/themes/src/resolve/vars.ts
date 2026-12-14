import { assertSafe, valueToCss } from '../css';
import { themeDefaults } from '../theme/defaults';
import { THEME_FIELDS } from '../theme/fields';
import { partsOf } from '../theme/layers';
import type { ThemePart } from '../theme/layers';
import type {
  BoxShadow,
  Color,
  DropShadow,
  Mode,
  Num,
  Paint,
  ThemeDefinition,
  ThemeField,
  ThemePlace,
  Tone,
} from '../theme/types';
import { num, resolveColor } from './color';
import type { Look } from './color';
import { resolveBox, resolveDrop, resolvePaint } from './paint';

export type Env = ReadonlyMap<string, unknown>;
export type Report = (place: ThemePlace, token: string, message: string) => void;
type Entry = { readonly place: ThemePlace } & ({ readonly value: unknown } | { readonly raw: string });

const FIELDS: ReadonlyMap<string, ThemeField> = new Map(THEME_FIELDS.map((field) => [field.token, field]));

export const pathOf = (token: string): string => FIELDS.get(token)?.path ?? `vars.${token}`;

function resolveValue(field: ThemeField, value: unknown, look: Look): unknown {
  valueToCss(field, value);
  switch (field.kind) {
    case 'color':
      return resolveColor(value as Color, look);
    case 'paint':
      return resolvePaint(value as Paint, look);
    case 'drops':
      return (value as readonly DropShadow[]).map((shadow) => resolveDrop(shadow, look));
    case 'boxes':
      return (value as readonly BoxShadow[]).map((shadow) => resolveBox(shadow, look));
    case 'length':
      return num(value as Num);
    case 'shown':
    case 'flag':
      return Boolean(value);
    case 'fonts':
      if ((value as readonly string[]).some((name) => name.startsWith('var(')))
        throw new Error('refers to a variable that only a browser can read');
      return [...(value as readonly string[])];
    default:
      return value;
  }
}

function compute(parts: readonly ThemePart[], parent: Env, report: Report): Env {
  const own = new Map<string, Entry>();
  for (const { place, values, vars } of parts) {
    for (const [token, value] of Object.entries(values)) own.set(token, { place, value });
    for (const [name, raw] of Object.entries(vars)) own.set(name, { place, raw });
  }
  const env = new Map(parent);
  const done = new Set<string>();
  const busy = new Set<string>();
  const read = (name: string, entry: Entry): unknown => {
    if ('value' in entry) return entry.value === null ? undefined : resolveValue(FIELDS.get(name)!, entry.value, look);
    const text = assertSafe(entry.raw);
    if (text.trim() === 'initial') return undefined;
    if (FIELDS.has(name)) throw new Error('is raw CSS, which only a browser can read');
    try {
      return resolveColor(text, look);
    } catch {
      return { raw: text };
    }
  };
  const look: Look = (name) => {
    const entry = own.get(name);
    if (!entry) return parent.get(name);
    if (done.has(name)) return env.get(name);
    if (busy.has(name)) throw new Error(`variable ${name} refers to itself`);
    busy.add(name);
    env.delete(name);
    try {
      const value = read(name, entry);
      if (value !== undefined) env.set(name, value);
    } catch (error) {
      report(entry.place, name, (error as Error).message);
    }
    done.add(name);
    return env.get(name);
  };
  for (const name of own.keys()) look(name);
  return env;
}

export interface Envs {
  readonly root: Env;
  at(tone: Tone, guest: boolean): Env;
}

export function envsOf(theme: ThemeDefinition, mode: Mode, report: Report): Envs {
  const parts = [...partsOf(theme, 'light'), ...(mode === 'dark' && theme.dark ? partsOf(theme.dark, 'dark') : [])];
  const root = compute(
    [...partsOf(themeDefaults, 'light'), ...parts.filter(({ place }) => place.kind === 'root')],
    new Map(),
    report,
  );
  return {
    root,
    at(tone, guest) {
      const kinds = guest ? ['tile', 'tones', 'guest', 'guestTones'] : ['tile', 'tones'];
      const own = parts.filter(
        ({ place }) => kinds.includes(place.kind) && (!('tone' in place) || place.tone === tone),
      );
      return compute(own, root, report);
    },
  };
}
