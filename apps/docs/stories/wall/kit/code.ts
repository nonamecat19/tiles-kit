import { DEFAULTS } from '@tiles-kit/core';
import type { Settings } from '@tiles-kit/core';
import { literal } from '../../../src/ui/index.ts';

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

export const optionsCode = (args: Args): string => literal(changed(args));

const withOptions = (args: Args) => {
  const options = optionsCode(args);
  return options === '{}' ? '' : `, ${options}`;
};

export const scriptCode = (args: Args, more = ''): string =>
  `import { wall } from 'tiles-kit/core';\nimport 'tiles-kit/core/css';\n\nconst stage = wall('[data-wall]'${withOptions(args)});${more && `\n${more}`}`;

export const globalCode = (args: Args): string => `TilesKit.wall('[data-wall]'${withOptions(args)});`;

const JS_ONLY = ['cols', 'breaks', 'areas', 'tiles', 'labels'];

export function attributeCode(args: Args): string {
  const own = Object.entries(changed(args));
  const list = own.filter(([key]) => !JS_ONLY.includes(key)).map(([key, value]) => `data-${key}="${value}"`);
  const missing = own.map(([key]) => key).filter((key) => JS_ONLY.includes(key));
  const body = list.length ? `<div\n  data-wall\n  ${list.join('\n  ')}\n>…</div>` : '<div data-wall>…</div>';
  return missing.length ? `${body}\n\nNo attribute, JS only: ${missing.join(', ')}` : body;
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
