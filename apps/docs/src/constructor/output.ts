import { motionOf, presets } from '@tiles-kit/themes';
import type { Layer, Preset, Tone, Vars } from '@tiles-kit/themes';
import { basePreset, build, overrides } from './state';
import type { Design } from './state';

interface Rule {
  dark: boolean;
  level: 'root' | 'tile';
  selector: string;
  tone: Tone | undefined;
  guest: boolean;
  vars: Record<string, string>;
}

function rules(preset: Preset): Rule[] {
  const of = (layer: Layer, dark: boolean): Rule[] => {
    const make = (
      level: Rule['level'],
      selector: string,
      vars: Vars | undefined,
      guest = false,
      tone?: Tone,
    ): Rule[] => (vars ? [{ dark, level, selector, tone, guest, vars: vars as Record<string, string> }] : []);
    const toned = (tones: Layer['tones'], guest: boolean): Rule[] =>
      (Object.entries(tones ?? {}) as [Tone, Vars][]).flatMap(([tone, vars]) =>
        make('tile', `:where(${guest ? '[data-slot]' : ''}[data-tone="${tone}"])`, vars, guest, tone),
      );
    return [
      ...make('root', '', layer.vars),
      ...make('tile', ':where([data-tile])', layer.tile),
      ...toned(layer.tones, false),
      ...make('tile', ':where([data-slot])', layer.guest, true),
      ...toned(layer.guestTones, true),
    ];
  };
  return [...of(preset, false), ...(preset.dark ? of(preset.dark, true) : [])];
}

const meets = (a: Rule, b: Rule): boolean => a.level === b.level && (!a.tone || !b.tone || a.tone === b.tone);
const key = (r: Rule): string => `${r.dark ? 'dark' : 'light'}|${r.selector}`;

export function cssDiff(state: Design): string {
  const all = rules(build(state));
  const changed = rules({ name: state.base, ...overrides(state) }).map((rule) => {
    const vars = { ...rule.vars };
    const whole = all.find((r) => key(r) === key(rule))!.vars;
    for (const name of Object.keys(rule.vars).map(motionOf))
      if (name && whole[name] !== undefined) vars[name] = whole[name];
    return { ...rule, vars };
  });
  const root = `[data-theme="${state.base}"]`;
  return all
    .map((rule, at) => {
      const own = changed.find((r) => key(r) === key(rule));
      const earlier = all
        .slice(0, at)
        .flatMap((r) => changed.filter((c) => key(c) === key(r)))
        .filter((r) => meets(r, rule));
      const vars = Object.entries(rule.vars).filter(
        ([name]) => own?.vars[name] !== undefined || earlier.some((r) => name in r.vars),
      );
      if (!vars.length) return '';
      const scope = rule.dark ? `${root}:where([data-mode="dark"])` : root;
      return `${scope}${rule.selector ? ` ${rule.selector}` : ''} {\n${vars.map(([name, value]) => `  ${name}: ${value};`).join('\n')}\n}\n`;
    })
    .filter(Boolean)
    .join('\n');
}

const quote = (text: string): string => `'${text.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;

function literal(value: unknown, indent: string): string {
  if (typeof value !== 'object' || value === null) return quote(String(value));
  const inner = `${indent}  `;
  const lines = Object.entries(value).map(
    ([name, item]) => `${inner}${/^[a-z]\w*$/i.test(name) ? name : quote(name)}: ${literal(item, inner)},`,
  );
  return lines.length ? `{\n${lines.join('\n')}\n${indent}}` : '{}';
}

export function extendCode(base: string, changes: Partial<Preset>, name: string): string {
  return `import { extendTheme, presets, themeToCss } from '@tiles-kit/themes';

export const theme = extendTheme(presets.${base}, ${literal({ name, ...changes }, '')});

export const css = themeToCss(theme);
`;
}

export const tsDiff = (state: Design, name: string): string =>
  extendCode(basePreset(state).name, overrides(state), name);

export const jsonDiff = (state: Design, name: string): string => JSON.stringify({ name, ...overrides(state) }, null, 2);

export const isThemeName = (name: string): boolean => /^[a-z0-9_-]+$/i.test(name) && !Object.hasOwn(presets, name);
