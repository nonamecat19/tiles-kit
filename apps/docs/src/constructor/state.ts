import { TONES, extendTheme, isThemeName, presets, themeRules } from '@tiles-kit/themes';
import type { Mode, ThemeDefinition, ThemeName, ThemePlace, ThemeRule, Tone } from '@tiles-kit/themes';
import { defaultOf, layerRules } from '../reference/index.ts';
import { overrides } from './overrides.ts';

export type Vars = Readonly<Record<string, string>>;
export interface Layer {
  vars?: Vars;
  tile?: Vars;
  guest?: Vars;
  tones?: Partial<Record<Tone, Vars>>;
  guestTones?: Partial<Record<Tone, Vars>>;
}

export interface Design {
  readonly base: ThemeName;
  readonly light: Layer;
  readonly dark: Layer;
}

const FLAT = ['vars', 'tile', 'guest'] as const;
const TONED = ['tones', 'guestTones'] as const;
const FLAT_OF = { root: 'vars', tile: 'tile', guest: 'guest' } as const;
const NAME = /^--tk-[a-z0-9-]+$/;
const UNSAFE = /[;{}<>\\]|url\(|image-set\(|@import/i;

export const design = (base: ThemeName = 'masonry'): Design => ({ base, light: {}, dark: {} });

const compiles = (name: string, value: string): boolean => {
  try {
    layerRules({ common: { vars: { [name]: value } } });
    return true;
  } catch {
    return false;
  }
};

export const safeVar = (name: string, value: unknown): value is string =>
  NAME.test(name) && typeof value === 'string' && value.length < 2000 && !UNSAFE.test(value) && compiles(name, value);

const read = (layer: Layer, place: ThemePlace): Vars | undefined =>
  'tone' in place ? layer[place.kind]?.[place.tone] : layer[FLAT_OF[place.kind]];

function write(layer: Layer, place: ThemePlace, name: string, value: string | undefined): Layer {
  const vars: Record<string, string> = { ...read(layer, place) };
  if (value === undefined) delete vars[name];
  else vars[name] = value;
  const out: Layer = { ...layer };
  const empty = Object.keys(vars).length === 0;
  if ('tone' in place) {
    const tones = { ...out[place.kind] };
    if (empty) delete tones[place.tone];
    else tones[place.tone] = vars;
    if (Object.keys(tones).length) out[place.kind] = tones;
    else delete out[place.kind];
  } else if (empty) delete out[FLAT_OF[place.kind]];
  else out[FLAT_OF[place.kind]] = vars;
  return out;
}

export const baseTheme = (state: Design): ThemeDefinition => presets[state.base];

export const build = (state: Design, name: string = state.base): ThemeDefinition =>
  extendTheme(baseTheme(state), overrides(state, name));

const isPlace = (a: ThemePlace, b: ThemePlace): boolean =>
  a.kind === b.kind && a.mode === b.mode && (!('tone' in a) || !('tone' in b) || a.tone === b.tone);

export const varsAt = (rules: readonly ThemeRule[], place: ThemePlace): Vars =>
  rules.find((rule) => isPlace(rule.place, place))?.vars ?? {};

const built = new WeakMap<Design, ThemeRule[]>();

function rulesOf(state: Design): ThemeRule[] {
  let rules = built.get(state);
  if (!rules) built.set(state, (rules = themeRules(build(state))));
  return rules;
}

export function current(state: Design, place: ThemePlace, name: string): string | undefined {
  const rules = rulesOf(state);
  const dark = place.mode === 'dark' ? varsAt(rules, place)[name] : undefined;
  const found = dark ?? varsAt(rules, { ...place, mode: 'light' })[name];
  return found ?? (place.kind === 'root' ? defaultOf(name) : undefined);
}

export const isChanged = (state: Design, place: ThemePlace, name: string): boolean =>
  read(state[place.mode], place)?.[name] !== undefined;

export function change(state: Design, place: ThemePlace, name: string, value: string | undefined): Design {
  const key: Mode = place.mode;
  const without: Design = { ...state, [key]: write(state[key], place, name, undefined) };
  if (value === undefined || value === current(without, place, name)) return without;
  return { ...without, [key]: write(without[key], place, name, value) };
}

export function countChanges(state: Design): number {
  return [state.light, state.dark].reduce((sum, layer) => {
    const flat = FLAT.reduce((n, kind) => n + Object.keys(layer[kind] ?? {}).length, 0);
    const toned = TONED.reduce(
      (n, kind) => n + Object.values(layer[kind] ?? {}).reduce((m, vars) => m + Object.keys(vars).length, 0),
      0,
    );
    return sum + flat + toned;
  }, 0);
}

export function bodyToken(base: ThemeName, tone: Tone): string {
  const rules = themeRules(presets[base]);
  const own = varsAt(rules, { kind: 'tones', mode: 'light', tone });
  const shared = varsAt(rules, { kind: 'tile', mode: 'light' })['--tk-body'];
  if (own['--tk-body'] === undefined && shared)
    for (const [, name] of shared.matchAll(/var\((--tk-[a-z0-9-]+)/g)) if (own[name!] !== undefined) return name!;
  return '--tk-body';
}

const cleanVars = (vars: unknown): Vars => {
  if (!vars || typeof vars !== 'object') return {};
  return Object.fromEntries(Object.entries(vars).filter(([name, value]) => safeVar(name, value)));
};

function cleanLayer(input: unknown): Layer {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const out: Layer = {};
  for (const kind of FLAT) {
    const vars = cleanVars(raw[kind]);
    if (Object.keys(vars).length) out[kind] = vars;
  }
  for (const kind of TONED) {
    const source = (raw[kind] ?? {}) as Record<string, unknown>;
    const tones: Partial<Record<Tone, Vars>> = {};
    for (const tone of TONES) {
      const vars = cleanVars(source[tone]);
      if (Object.keys(vars).length) tones[tone] = vars;
    }
    if (Object.keys(tones).length) out[kind] = tones;
  }
  return out;
}

export function encode(state: Design): string {
  if (state.base === 'masonry' && countChanges(state) === 0) return '';
  const bytes = new TextEncoder().encode(JSON.stringify([state.base, state.light, state.dark]));
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export function decode(text: string): Design {
  if (!text) return design();
  try {
    const bytes = Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
    const [base, light, dark] = JSON.parse(new TextDecoder().decode(bytes)) as [unknown, unknown, unknown];
    if (typeof base !== 'string' || !isThemeName(base)) return design();
    return { base, light: cleanLayer(light), dark: cleanLayer(dark) };
  } catch {
    return design();
  }
}
