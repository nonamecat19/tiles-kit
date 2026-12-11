import { extendTheme, presets } from '@tiles-kit/themes';
import type { Layer, Mode, Preset, Tone, Vars } from '@tiles-kit/themes';
import { defaultOf, isToken } from '../demo/tokens';

export interface Design {
  base: string;
  light: Layer;
  dark: Layer;
}

export type Place =
  { kind: 'vars' | 'tile' | 'guest'; mode: Mode } | { kind: 'tones' | 'guestTones'; mode: Mode; tone: Tone };

const FLAT = ['vars', 'tile', 'guest'] as const;
const TONED = ['tones', 'guestTones'] as const;
const TONES: readonly Tone[] = ['a', 'b', 'c', 'd'];
const NAME = /^--tk-[a-z0-9-]+$/;
const UNSAFE = /[;{}<>\\]|url\(|image-set\(|@import/i;

export const design = (base = 'masonry'): Design => ({ base, light: {}, dark: {} });

export const safeVar = (name: string, value: unknown): value is string =>
  NAME.test(name) && typeof value === 'string' && value.trim() !== '' && value.length < 2000 && !UNSAFE.test(value);

export function read(layer: Layer, place: Place): Vars | undefined {
  return place.kind === 'tones' || place.kind === 'guestTones' ? layer[place.kind]?.[place.tone] : layer[place.kind];
}

function write(layer: Layer, place: Place, name: string, value: string | undefined): Layer {
  const vars: Record<string, string> = { ...(read(layer, place) as Record<string, string> | undefined) };
  if (value === undefined) delete vars[name];
  else vars[name] = value;
  const out: Layer = { ...layer };
  const empty = Object.keys(vars).length === 0;
  if (place.kind === 'tones' || place.kind === 'guestTones') {
    const tones = { ...out[place.kind] };
    if (empty) delete tones[place.tone];
    else tones[place.tone] = vars as Vars;
    if (Object.keys(tones).length) out[place.kind] = tones;
    else delete out[place.kind];
  } else if (empty) delete out[place.kind];
  else out[place.kind] = vars as Vars;
  return out;
}

export function overrides(state: Design): Partial<Preset> {
  return { ...state.light, ...(Object.keys(state.dark).length ? { dark: state.dark } : {}) };
}

export const basePreset = (state: Design): Preset => presets[state.base] ?? presets['masonry']!;

export const build = (state: Design, name = state.base): Preset =>
  extendTheme(basePreset(state), { ...overrides(state), name });

export function current(state: Design, place: Place, name: string): string | undefined {
  const theme = build(state);
  const layers: Layer[] = place.mode === 'dark' ? [theme, theme.dark ?? {}] : [theme];
  let found: string | undefined;
  for (const layer of layers) found = (read(layer, place) as Record<string, string> | undefined)?.[name] ?? found;
  return found ?? (place.kind === 'vars' && isToken(name) ? defaultOf(name) : undefined);
}

const side = (mode: Mode): 'light' | 'dark' => (mode === 'dark' ? 'dark' : 'light');

export const isChanged = (state: Design, place: Place, name: string): boolean =>
  (read(state[side(place.mode)], place) as Record<string, string> | undefined)?.[name] !== undefined;

export function change(state: Design, place: Place, name: string, value: string | undefined): Design {
  const key = side(place.mode);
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

export function bodyToken(preset: Preset, tone: Tone): string {
  const own = preset.tones?.[tone] as Record<string, string> | undefined;
  const shared = preset.tile?.['--tk-body'];
  if (own?.['--tk-body'] === undefined && shared)
    for (const [, name] of shared.matchAll(/var\((--tk-[a-z0-9-]+)/g)) if (own?.[name!] !== undefined) return name!;
  return '--tk-body';
}

const cleanVars = (vars: unknown): Vars => {
  if (!vars || typeof vars !== 'object') return {};
  return Object.fromEntries(Object.entries(vars).filter(([name, value]) => safeVar(name, value))) as Vars;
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
    if (typeof base !== 'string' || !Object.hasOwn(presets, base)) return design();
    return { base, light: cleanLayer(light), dark: cleanLayer(dark) };
  } catch {
    return design();
  }
}
