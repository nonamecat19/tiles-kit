import { themeDefaults } from './theme/defaults';
import { THEME_FIELDS } from './theme/fields';
import { partsOf, themeParts } from './theme/layers';
import type { ThemePart } from './theme/layers';
import type {
  BoxShadow,
  Color,
  DropShadow,
  Gradient,
  Num,
  Paint,
  PaintLayer,
  PlacedLayer,
  Pointer,
  Stop,
  ThemeDefinition,
  ThemeField,
  ThemePlace,
} from './theme/types';

const FIELDS = new Map(THEME_FIELDS.map((field) => [field.token as string, field]));

const CLOSING: Readonly<Record<string, string>> = { '(': ')', '[': ']' };
const cannotStand = (text: unknown) => new Error(`${JSON.stringify(text)} cannot stand in a CSS declaration`);

export function assertSafe(text: string): string {
  if (typeof text !== 'string' || text.trim() === '' || /[<\\\n\r\f]|\/\*|url\((?![ \t]*["'])/i.test(text))
    throw cannotStand(text);
  const open: string[] = [];
  let quote = '';
  for (const ch of text) {
    if (quote) {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (CLOSING[ch]) open.push(CLOSING[ch]);
    else if (ch === ')' || ch === ']') {
      if (open.pop() !== ch) throw cannotStand(text);
    } else if (';{}!'.includes(ch)) throw cannotStand(text);
  }
  if (open.length || quote) throw cannotStand(text);
  return text;
}

const COLOR =
  /^(#[0-9a-f]{3,8}|[a-z]+|(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|var)\([^()]*(\([^()]*(\([^()]*\)[^()]*)*\)[^()]*)*\))$/i;
const NOT_COLOR = /^(none|initial|inherit|unset|revert|default)$/i;
function assertColor(text: unknown): string {
  if (typeof text !== 'string' || !COLOR.test(text) || NOT_COLOR.test(text))
    throw new Error(
      `${JSON.stringify(text)} is not a color. Use { type: 'linear', stops: [...] } for a gradient, null for unset, [] for none, or vars for raw CSS`,
    );
  return assertSafe(text);
}

const shown = (value: unknown): string => JSON.stringify(value) ?? String(value);
const finite = (n: unknown, unit: string): string => {
  if (typeof n !== 'number' || !Number.isFinite(n))
    throw new Error(`needs a number, got ${typeof n === 'string' ? JSON.stringify(n) : String(n)}`);
  return `${n}${unit}`;
};
const oneOf = <T>(value: T, words: readonly unknown[]): T => {
  if (!words.includes(value)) throw new Error(`must be one of ${words.join(', ')}, got ${JSON.stringify(value)}`);
  return value;
};

export function numText(n: Num | Pointer, unit: string): string {
  if (typeof n === 'number') return finite(n, unit);
  if (typeof n === 'string') {
    if (!/^-?(\d+\.?\d*|\.\d+)%$/.test(n)) throw new Error(`needs a number or a percentage, got "${n}"`);
    return n;
  }
  if (typeof n !== 'object' || n === null || Array.isArray(n)) return finite(n, unit);
  if ('pointer' in n) return `var(--tk-p${oneOf(n.pointer, ['x', 'y'])},${numText(n.rest, unit)})`;
  const term = (value: number | undefined, of: string): string => {
    const text = value === undefined ? '' : finite(value, of);
    return value === 0 ? '' : text;
  };
  const terms = [
    term(n.base, unit),
    term(n.pct, '%'),
    ...(['mx', 'my', 'hue'] as const).map((key) => {
      const by = term(n[key], unit);
      return by && (by === '1' ? `var(--tk-${key},0)` : `var(--tk-${key},0)*${by}`);
    }),
  ].filter(Boolean);
  if (!terms.length) return `0${unit}`;
  return terms.length === 1 && !terms[0]!.includes('*') ? terms[0]! : `calc(${terms.join(' + ')})`;
}

export function colorText(c: Color): string {
  if (typeof c !== 'object' || c === null || !('ink' in c || 'oklch' in c)) return assertColor(c);
  if ('ink' in c)
    return c.ink === 1
      ? 'currentColor'
      : `color-mix(in srgb,currentColor ${Number((Number(finite(c.ink, '')) * 100).toFixed(4))}%,transparent)`;
  if (!Array.isArray(c.oklch) || c.oklch.length < 3 || c.oklch.length > 4)
    throw new Error(
      `needs oklch as [lightness, chroma, hue] or [lightness, chroma, hue, alpha], got ${shown(c.oklch)}`,
    );
  const [l, k, h, alpha] = c.oklch;
  return `oklch(${numText(l, '')} ${numText(k, '')} ${numText(h, '')}${alpha === undefined ? '' : ` / ${finite(alpha, '')}`})`;
}

const stopText = (stop: Stop, unit: string): string => {
  if (!Array.isArray(stop)) return colorText(stop as Color);
  const [color, ...at] = stop as readonly [Color, Num?, Num?];
  return [colorText(color), ...at.filter((n) => n !== undefined).map((n) => numText(n, unit))].join(' ');
};

function gradientText(g: Gradient): string {
  const name = `${g.repeat ? 'repeating-' : ''}${oneOf(g.type, ['linear', 'radial', 'conic'])}-gradient`;
  if (!Array.isArray(g.stops) || g.stops.length < 2) throw new Error('a gradient needs at least two stops');
  const stops = g.stops.map((stop) => stopText(stop, g.type === 'conic' ? 'deg' : 'px')).join(',');
  if (g.type === 'linear') return `${name}(${g.angle === undefined ? '' : `${numText(g.angle, 'deg')},`}${stops})`;
  const at = g.at ? `at ${numText(g.at[0], 'px')} ${numText(g.at[1], 'px')}` : '';
  const lead =
    g.type === 'conic'
      ? [g.from === undefined ? '' : `from ${numText(g.from, 'deg')}`, at]
      : [
          g.shape === undefined ? '' : oneOf(g.shape, ['circle', 'ellipse']),
          ...[g.size?.[0], g.size?.[1]].filter((n) => n !== undefined).map((n) => numText(n, 'px')),
          at,
        ];
  const head = lead.filter(Boolean).join(' ');
  return `${name}(${head && `${head},`}${stops})`;
}

const isGradient = (paint: Color | Gradient): paint is Gradient =>
  typeof paint === 'object' && paint !== null && 'stops' in paint;
const isPlaced = (layer: unknown): layer is PlacedLayer =>
  typeof layer === 'object' && layer !== null && 'paint' in layer;

export function paintText(paint: Paint): string {
  const layers = Array.isArray(paint) ? (paint as readonly PaintLayer[]) : [paint as PaintLayer];
  if (!layers.length) return 'none';
  return layers
    .map((layer, i) => {
      const placed: PlacedLayer = isPlaced(layer) ? layer : { paint: layer };
      const { position, size, tiled } = placed;
      const flat = !isGradient(placed.paint);
      const bare = isGradient(placed.paint) ? gradientText(placed.paint) : colorText(placed.paint);
      const image = flat && (i < layers.length - 1 || position || size) ? `linear-gradient(${bare},${bare})` : bare;
      const place = (pair: readonly [Num, Num]) => pair.map((n) => numText(n, 'px')).join(' ');
      return [
        image,
        position || size ? `${place(position ?? [0, 0])}${size ? `/${place(size)}` : ''}` : '',
        tiled === false ? 'no-repeat' : '',
      ]
        .filter(Boolean)
        .join(' ');
    })
    .join(',');
}

const dropText = (s: DropShadow) =>
  `drop-shadow(${numText(s.dx ?? 0, 'px')} ${numText(s.dy ?? 0, 'px')} ${finite(s.blur ?? 0, 'px')} ${colorText(s.color)})`;
const boxText = (s: BoxShadow) =>
  `${s.inset ? 'inset ' : ''}${numText(s.dx ?? 0, 'px')} ${numText(s.dy ?? 0, 'px')} ${finite(s.blur ?? 0, 'px')} ${finite(s.spread ?? 0, 'px')} ${colorText(s.color)}`;

function shadowsText<T>(value: unknown, text: (shadow: T) => string, between: string): string {
  const isShadow = (one: unknown) => typeof one === 'object' && one !== null && !Array.isArray(one);
  if (!Array.isArray(value) || !value.every(isShadow))
    throw new Error(`needs a list of shadows like [{ dy: 2, blur: 4, color: '#000' }], got ${shown(value)}`);
  return value.map(text).join(between) || 'none';
}

const GENERIC =
  /^(serif|sans-serif|monospace|cursive|fantasy|math|emoji|system-ui|ui-(serif|sans-serif|monospace|rounded))$/;
const fontText = (name: string): string => {
  if (GENERIC.test(name) || /^var\(--[a-z0-9_-]+\)$/i.test(name)) return name;
  if (typeof name !== 'string' || name.trim() === '' || /[<\\"\n\r\f]/.test(name))
    throw new Error(`${JSON.stringify(name)} is not a font name`);
  return `"${name}"`;
};

export function valueToCss({ kind, words }: ThemeField, value: unknown): string {
  if (value === null) return 'initial';
  switch (kind) {
    case 'px':
      return finite(value as number, 'px');
    case 'number':
      return finite(value as number, '');
    case 'em':
      return finite(value as number, 'em');
    case 'seconds':
      return finite(value as number, 's');
    case 'joint':
      return typeof value === 'number' ? finite(value, 'px') : (oneOf(value, ['equal', 'gap']) as string);
    case 'word':
      return oneOf(value, words!) as string;
    case 'length':
      return numText(value as Num, 'px');
    case 'shown':
      return value ? 'block' : 'none';
    case 'flag':
      return value ? '1' : 'initial';
    case 'fonts':
      if (!Array.isArray(value) || !value.length) throw new Error('needs a list of font names');
      return value.map(fontText).join(',');
    case 'color':
      return colorText(value as Color);
    case 'paint':
      return paintText(value as Paint);
    case 'drops':
      return shadowsText(value, dropText, ' ');
    case 'boxes':
      return shadowsText(value, boxText, ',');
  }
}

export type Fault = (path: string, token: string, message: string) => void;
const raise: Fault = (path, _token, message) => {
  throw new Error(`${path} ${message}`);
};

export function varsOf(part: ThemePart, fault: Fault = raise): Record<string, string> {
  const out: Record<string, string> = {};
  const put = (name: string, path: string, write: () => string) => {
    try {
      out[name] = write();
    } catch (error) {
      fault(path, name, (error as Error).message);
    }
  };
  for (const [token, value] of Object.entries(part.values)) {
    const field = FIELDS.get(token)!;
    put(token, field.path, () => valueToCss(field, value));
  }
  for (const [name, text] of Object.entries(part.vars)) {
    if (/^--tk-[a-z0-9-]+$/.test(name)) put(name, `vars.${name}`, () => assertSafe(text));
    else fault(`vars.${name}`, name, 'is not a --tk- variable name');
  }
  return out;
}

const body = (vars: Record<string, string>) =>
  Object.entries(vars)
    .map(([name, text]) => `${name}:${text}`)
    .join(';');
const rule = (selector: string, vars: Record<string, string>) => `${selector}{${body(vars)}}\n`;

export interface ThemeRule {
  readonly place: ThemePlace;
  readonly selector: string;
  readonly vars: Readonly<Record<string, string>>;
}
export function assertName(theme: ThemeDefinition): void {
  const name: unknown = theme?.name;
  const isObject = typeof theme === 'object' && theme !== null;
  if (typeof name !== 'string' || !/^[a-z0-9_-]+$/i.test(name))
    throw new Error(
      `tiles-kit: theme name "${String(name)}" must use letters, digits, "-" or "_"${isObject ? '' : `. Got ${shown(theme)} instead of a theme object`}`,
    );
}
export function themeError(theme: ThemeDefinition, place: ThemePlace, message: string): Error {
  const where = 'tone' in place ? `${place.kind}.${place.tone}` : place.kind;
  return new Error(`tiles-kit: theme "${theme.name}", ${place.mode}, ${where}: ${message}`);
}
export function themeRules(theme: ThemeDefinition): ThemeRule[] {
  assertName(theme);
  return themeParts(theme).map((part) => {
    const { place, selector } = part;
    try {
      return { place, selector, vars: varsOf(part) };
    } catch (error) {
      throw themeError(theme, place, (error as Error).message);
    }
  });
}

function rulesToCss(rules: readonly ThemeRule[], scope: string): string {
  const root = `[data-theme="${scope}"]`;
  return rules
    .map(({ place, selector, vars }) =>
      rule(`${root}${place.mode === 'dark' ? ':where([data-mode="dark"])' : ''}${selector && ` ${selector}`}`, vars),
    )
    .join('');
}

export const themeToCss = (theme: ThemeDefinition): string => rulesToCss(themeRules(theme), theme.name);

function digest(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

const RETURNING = [
  'ink',
  'mu',
  'on',
  'hot',
  'onhot',
  'num-ink',
  'done',
  'ondone',
  'warning',
  'onwarning',
  'error',
  'onerror',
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
const each = (entry: (name: string) => [string, string]) => Object.fromEntries(RETURNING.map(entry));
export function baseCss(): string {
  const { page, type, common } = themeDefaults;
  const [root] = partsOf({ page, type, common }, 'light');
  return (
    rule(':where([data-theme])', { ...varsOf(root!), ...each((n) => [`--tk-root-${n}`, `var(--tk-${n})`]) }) +
    rule(
      ':where([data-theme] [data-tone] [data-tone])',
      each((n) => [`--tk-${n}`, `var(--tk-root-${n})`]),
    ) +
    ':where([data-theme][data-page]){min-height:100vh;background:var(--tk-ground);color:var(--tk-ink0);font-family:var(--tk-font)}\n'
  );
}

export interface CompiledCss {
  readonly id: string;
  readonly css: string;
}
export interface CompiledTheme {
  readonly scope: string;
  readonly styles: readonly [base: CompiledCss, theme: CompiledCss];
}
const compiled = new WeakMap<ThemeDefinition, CompiledTheme>();
let base: CompiledCss | undefined;

export function compileTheme(theme: ThemeDefinition): CompiledTheme {
  const known = compiled.get(theme);
  if (known) return known;
  const rules = themeRules(theme);
  if (!base) {
    const css = baseCss();
    base = { id: `tiles-kit-base-${digest(css)}`, css };
  }
  const scope = `${theme.name}-${digest(rulesToCss(rules, theme.name))}`;
  const made: CompiledTheme = { scope, styles: [base, { id: `tiles-kit-${scope}`, css: rulesToCss(rules, scope) }] };
  compiled.set(theme, made);
  return made;
}
