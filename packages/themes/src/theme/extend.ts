import { THEME_FIELDS } from './fields';
import { partsOf } from './layers';
import type { Look, ThemeDefinition, ThemeLayer, ThemeOverrides, Tone, Tones } from './types';

type Tree = { readonly [key: string]: unknown };
const GROUPS = new Set(
  THEME_FIELDS.flatMap(({ path }) => {
    const keys = path.split('.');
    return keys.slice(1).map((_, i) => keys.slice(0, i + 1).join('.'));
  }),
);
const FIELD_BY_PATH = new Map(THEME_FIELDS.map((field) => [field.path, field]));

function merge(a: Tree | undefined, b: Tree | undefined, path = ''): Tree {
  const out: Record<string, unknown> = { ...a };
  for (const [key, value] of Object.entries(b ?? {})) {
    if (value === undefined) continue;
    const at = path ? `${path}.${key}` : key;
    out[key] = GROUPS.has(at) ? merge(a?.[key] as Tree | undefined, value as Tree, at) : value;
  }
  return out;
}

const tokensOf = (layer: ThemeLayer): string[] =>
  partsOf(layer, 'light').flatMap(({ values, vars }) => [...Object.keys(values), ...Object.keys(vars)]);

function settle(tree: Tree, inherited: ReadonlySet<string>, vars: Look['vars']): Tree {
  const read = (path: string) => path.split('.').reduce<unknown>((at, key) => (at as Tree | undefined)?.[key], tree);
  let out = tree;
  for (const { token, path, moving } of THEME_FIELDS) {
    if (!moving || !inherited.has(moving)) continue;
    if (read(path) === undefined && vars?.[token] === undefined) continue;
    const target = path === 'page.shadow' ? 'page.moving.shadow' : `moving.${path === 'bodyAlt' ? 'body' : path}`;
    if (!FIELD_BY_PATH.has(target) || read(target) !== undefined || vars?.[moving] !== undefined) continue;
    const reset = target.split('.').reduceRight<unknown>((value, key) => ({ [key]: value }), null);
    out = merge(out, reset as Tree);
  }
  return out;
}

function mergeLook(a: Look | undefined, b: Look | undefined, inherited: ReadonlySet<string>): Look | undefined {
  if (!b) return a;
  const { vars: own, ...fields } = b;
  const right = settle(fields as Tree, inherited, own) as Look;
  const set = new Set(tokensOf({ tile: right }));
  const kept = Object.fromEntries(Object.entries(a?.vars ?? {}).filter(([name]) => !set.has(name)));
  const vars = { ...kept, ...own };
  const out = merge(a as Tree | undefined, right as Tree) as Look;
  if (Object.keys(vars).length) return { ...out, vars };
  const { vars: _none, ...bare } = out;
  return bare;
}

function mergeTones(a: Tones | undefined, b: Tones | undefined, inherited: ReadonlySet<string>): Tones | undefined {
  if (!a && !b) return undefined;
  const out: { [T in Tone]?: Look | undefined } = { ...a };
  for (const tone of Object.keys(b ?? {}) as Tone[]) out[tone] = mergeLook(a?.[tone], b![tone], inherited);
  return out;
}

function mergeLayer(a: ThemeLayer, b: ThemeLayer, inherited: ReadonlySet<string>): ThemeLayer {
  const { wall, page, type } = b;
  const right = settle({ wall, page, type }, inherited, b.common?.vars);
  const rootSet = new Set(tokensOf(right as ThemeLayer));
  const base = a.common?.vars
    ? { ...a.common, vars: Object.fromEntries(Object.entries(a.common.vars).filter(([name]) => !rootSet.has(name))) }
    : a.common;
  const roots = merge({ wall: a.wall, page: a.page, type: a.type }, right);
  const out = {
    ...roots,
    common: mergeLook(base, b.common, inherited),
    tile: mergeLook(a.tile, b.tile, inherited),
    tones: mergeTones(a.tones, b.tones, inherited),
    guest: mergeLook(a.guest, b.guest, inherited),
    guestTones: mergeTones(a.guestTones, b.guestTones, inherited),
  };
  return Object.fromEntries(Object.entries(out).filter(([, value]) => value !== undefined));
}

export function extendTheme(base: ThemeDefinition, overrides: ThemeOverrides): ThemeDefinition {
  const inherited = new Set([...tokensOf(base), ...tokensOf(base.dark ?? {})]);
  const out: Record<string, unknown> = { name: overrides.name, ...mergeLayer(base, overrides, inherited) };
  const label = overrides.label ?? base.label;
  if (label !== undefined) out['label'] = label;
  if (base.dark || overrides.dark) out['dark'] = mergeLayer(base.dark ?? {}, overrides.dark ?? {}, inherited);
  return out as unknown as ThemeDefinition;
}
