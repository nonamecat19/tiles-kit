import { TONES, valueToCss } from '@tiles-kit/themes';
import type { ThemeField, ThemeLayer, ThemeOverrides } from '@tiles-kit/themes';
import { FIELDS } from '../reference/index.ts';
import type { Design, Layer, Vars } from './state.ts';

type Tree = Record<string, unknown>;

const NUMBER = /^(-?(?:\d+\.?\d*|\.\d+))(px|em|s)?$/;

function guess({ kind, path }: ThemeField, text: string): unknown {
  if (text === 'initial') return path.includes('moving.') ? null : undefined;
  if (kind === 'fonts') return undefined;
  if (kind === 'flag') return true;
  if (kind === 'shown') return text === 'block';
  if (kind === 'drops' || kind === 'boxes') return text === 'none' ? [] : undefined;
  if (kind === 'paint' && text === 'none') return [];
  return kind !== 'color' && kind !== 'paint' && NUMBER.test(text) ? parseFloat(text) : text;
}

const plain = (text: string): string => {
  const [, number, unit = ''] = NUMBER.exec(text) ?? [];
  return number === undefined ? text : `${Number(number)}${Number(number) === 0 ? '' : unit}`;
};

function valueOf(field: ThemeField, text: string): unknown {
  const value = guess(field, text);
  if (value === undefined) return undefined;
  try {
    return plain(valueToCss(field, value)) === plain(text) ? value : undefined;
  } catch {
    return undefined;
  }
}

function put(tree: Tree, path: string, value: unknown): void {
  const keys = path.split('.');
  const last = keys.pop()!;
  let at = tree;
  for (const key of keys) at = (at[key] ??= {}) as Tree;
  at[last] = value;
}

const isRoot = (path: string): boolean => /^(wall|page|type)\./.test(path);

function look(vars: Vars | undefined, root?: Tree): Tree | undefined {
  if (!vars) return undefined;
  const out: Tree = {};
  const raw: Record<string, string> = {};
  for (const [name, text] of Object.entries(vars)) {
    const field = FIELDS.get(name);
    const target = field && isRoot(field.path) ? root : out;
    const value = field && target ? valueOf(field, text) : undefined;
    if (value === undefined) raw[name] = text;
    else put(target!, field!.path, value);
  }
  if (Object.keys(raw).length) out['vars'] = raw;
  return Object.keys(out).length ? out : undefined;
}

const toned = (tones: Layer['tones']): Tree | undefined =>
  tones && Object.fromEntries(TONES.flatMap((tone) => (tones[tone] ? [[tone, look(tones[tone])]] : [])));

function layer({ vars, tile, tones, guest, guestTones }: Layer): ThemeLayer {
  const root: Tree = {};
  const parts: Tree = {
    common: look(vars, root),
    tile: look(tile),
    tones: toned(tones),
    guest: look(guest),
    guestTones: toned(guestTones),
  };
  const { wall, page, type } = root;
  return Object.fromEntries(Object.entries({ wall, page, type, ...parts }).filter(([, part]) => part !== undefined));
}

export const overrides = ({ light, dark }: Design, name: string): ThemeOverrides => ({
  name,
  ...layer(light),
  ...(Object.keys(dark).length ? { dark: layer(dark) } : {}),
});
