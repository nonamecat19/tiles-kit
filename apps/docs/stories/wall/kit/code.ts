import { DEFAULTS } from '@tiles-kit/core';
import type { Settings, WallOptions } from '@tiles-kit/core';

type Args = Record<string, unknown>;

const PIXELS = ['gap', 'r', 'inset', 'cell', 'ring', 'quant'];

export function changed(args: Args): Args {
  return Object.fromEntries(
    Object.entries(args).filter(
      ([key, value]) =>
        value !== undefined && value !== '' && (!(key in DEFAULTS) || DEFAULTS[key as keyof Settings] !== value),
    ),
  );
}

export function print(value: unknown, indent = ''): string {
  if (typeof value === 'string') return `'${value.replaceAll("'", "\\'")}'`;
  if (Array.isArray(value)) return `[${value.map((item) => print(item)).join(', ')}]`;
  if (value === null || typeof value !== 'object') return String(value);
  const entries = Object.entries(value);
  if (!entries.length) return '{}';
  const parts = entries.map(
    ([key, item]) => `${/^(\d+|[a-z_]\w*)$/i.test(key) ? key : `'${key}'`}: ${print(item, `${indent}  `)}`,
  );
  const line = `{ ${parts.join(', ')} }`;
  return line.length < 70 ? line : `{\n${parts.map((part) => `${indent}  ${part},`).join('\n')}\n${indent}}`;
}

export const optionsCode = (args: Args): string => print(changed(args));

const withOptions = (args: Args) => {
  const options = optionsCode(args);
  return options === '{}' ? '' : `, ${options}`;
};

export const scriptCode = (args: Args, more = ''): string =>
  `import { wall } from '@tiles-kit/core';\nimport '@tiles-kit/core/css';\n\nconst el = document.querySelector('[data-wall]');\nconst stage = wall(el${withOptions(args)});${more && `\n${more}`}`;

export const globalCode = (args: Args): string =>
  `const el = document.querySelector('[data-wall]');\nTilesKit.wall(el${withOptions(args)});`;

const areasText = (areas: Readonly<Record<number, readonly string[]>>) =>
  Object.entries(areas)
    .map(([cols, rows]) => `${cols}:${rows.join('|')}`)
    .join(';');

export function attributeCode(args: Args): string {
  const { cols, areas, breaks, ...rest } = changed(args) as WallOptions & Args;
  const list = Object.entries(rest).map(([key, value]) => `data-${key}="${value}"`);
  if (breaks)
    list.push(
      `data-breaks="${Object.entries(breaks)
        .map(([from, count]) => `${from}:${count}`)
        .join(' ')}"`,
    );
  if (areas) list.push(`data-areas="${areasText(areas)}"`);
  const body = list.length ? `<div\n  data-wall\n  ${list.join('\n  ')}\n>…</div>` : '<div data-wall>…</div>';
  return cols === undefined ? body : `${body}\n\nNo attribute, JS only: cols`;
}

export function variableCode(args: Args): string {
  const own = changed(args);
  const lines = Object.entries(own)
    .filter(([key]) => key in DEFAULTS)
    .map(([key, value]) => {
      const text =
        key === 'fill'
          ? value
            ? '1'
            : '0'
          : `${value}${typeof value === 'number' && PIXELS.includes(key) ? 'px' : ''}`;
      return `  --tk-${key}: ${text};`;
    });
  const missing = Object.keys(own).filter((key) => !(key in DEFAULTS));
  const body = `[data-wall] {${lines.length ? `\n${lines.join('\n')}\n` : ''}}`;
  return missing.length ? `${body}\n\nNo variable: ${missing.join(', ')}` : body;
}

export const codeOf = <A extends object>(make: (args: A) => string, language = 'html') => ({
  source: {
    type: 'code' as const,
    language,
    transform: (_: string, context: { args: unknown }) => make(context.args as A),
  },
  canvas: { sourceState: 'shown' as const },
});

export const pageCode = (html: string, args: Args = {}, more = ''): string =>
  `${html}\n\n<script type="module">\n${scriptCode(args, more)
    .split('\n')
    .map((line) => line && `  ${line}`)
    .join('\n')}\n</script>`;
