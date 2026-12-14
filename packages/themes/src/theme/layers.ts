import { THEME_FIELDS } from './fields';
import type {
  Look,
  Mode,
  ThemeDefinition,
  ThemeField,
  ThemeLayer,
  ThemeOverrides,
  ThemePlace,
  Tone,
  Tones,
} from './types';

export type Values = Record<string, unknown>;
export interface ThemePart {
  readonly place: ThemePlace;
  readonly selector: string;
  readonly values: Values;
  readonly vars: Readonly<Record<string, string>>;
}

export const TONES: readonly Tone[] = ['a', 'b', 'c', 'd'];
const isRootPath = (path: string) => /^(wall|page|type)\./.test(path);

const read = (from: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((at, key) => (at as Record<string, unknown> | null | undefined)?.[key], from);

const pick = (from: unknown, fields: readonly ThemeField[]): Values => {
  const out: Values = {};
  for (const { token, path } of fields) {
    const value = read(from, path);
    if (value !== undefined) out[token] = value;
  }
  return out;
};

export function partsOf(layer: ThemeLayer, mode: Mode): ThemePart[] {
  const looks = THEME_FIELDS.filter(({ path }) => !isRootPath(path));
  const roots = THEME_FIELDS.filter(({ path }) => isRootPath(path));
  const part = (place: ThemePlace, selector: string, look: Look | undefined, more: Values = {}): ThemePart => ({
    place,
    selector,
    values: { ...more, ...pick(look, looks) },
    vars: look?.vars ?? {},
  });
  const toned = (kind: 'tones' | 'guestTones', tones: Tones | undefined): ThemePart[] =>
    TONES.filter((tone) => tones?.[tone]).map((tone) =>
      part({ kind, mode, tone }, `:where(${kind === 'tones' ? '' : '[data-slot]'}[data-tone="${tone}"])`, tones![tone]),
    );
  return [
    part({ kind: 'root', mode }, '', layer.common, pick(layer, roots)),
    part({ kind: 'tile', mode }, ':where([data-tile],[data-tk])', layer.tile),
    ...toned('tones', layer.tones),
    part({ kind: 'guest', mode }, ':where([data-slot])', layer.guest),
    ...toned('guestTones', layer.guestTones),
  ].filter(({ values, vars }) => Object.keys(values).length + Object.keys(vars).length > 0);
}

export const themeParts = (theme: ThemeDefinition | ThemeOverrides): ThemePart[] => [
  ...partsOf(theme, 'light'),
  ...(theme.dark ? partsOf(theme.dark, 'dark') : []),
];
