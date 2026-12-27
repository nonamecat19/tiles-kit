import { describe, expect, test } from 'vitest';
import { checkTheme, compileTheme, presets, themeToCss } from '../src/index';
import type { ThemeDefinition } from '../src/index';

const { masonry } = presets;
const X = '0;}body{display:none}x{y:';
const ground = (value: unknown) => ({ page: { ...masonry.page, ground: value } });
const shadow = (value: object) => ({ page: { ...masonry.page, shadow: [{ color: '#000', ...value }] } });
const vars = (text: unknown, name = '--tk-x') => ({ common: { ...masonry.common, vars: { [name]: text } } });
const body = (value: unknown) => ({ tile: { body: value } });
const two = ['red', 'blue'];

const REFUSED: Record<string, object> = {
  'live base': shadow({ dy: { base: X } }),
  'live pct': shadow({ dy: { pct: X } }),
  'live mx': shadow({ dy: { mx: X } }),
  'live my': shadow({ dy: { my: X } }),
  'live hue': shadow({ dy: { hue: X } }),
  'not finite inside live': body({ type: 'linear', angle: { base: Number.NaN, mx: Infinity }, stops: two }),
  'not a number as the only live part': shadow({ dy: { base: Number.NaN } }),
  'list as a number': shadow({ dy: [1] }),
  percentage: shadow({ dy: `${X}%` }),
  'percentage with a line break': shadow({ dy: '5%\n' }),
  blur: shadow({ blur: X }),
  spread: { common: { ...masonry.common, controls: { thumb: { shadow: [{ spread: X, color: '#000' }] } } } },
  alpha: ground({ oklch: [1, 0, 0, X] }),
  lightness: ground({ oklch: [X, 0, 0] }),
  ink: ground({ ink: X }),
  'gradient type': body({ type: X, stops: two }),
  'gradient shape': body({ type: 'radial', shape: X, stops: two }),
  'gradient pointer': body({ type: 'radial', at: [{ pointer: X, rest: 0 }, 0], stops: two }),
  'gradient with one stop': body({ type: 'linear', stops: ['red'] }),
  'gradient color': body({ type: 'linear', stops: ['red', 'blue);}body{display:none'] }),
  'layer in a layer': body([['red']]),
  'layer position': body({ paint: 'red', position: [X, 0] }),
  'layer that is null': body([null, 'red']),
  'gradient as text': body('linear-gradient(red,blue)'),
  word: { wall: { corner: 'x' } },
  'word with a semicolon': { wall: { corner: 'initial;' } },
  joint: { wall: { joint: X } },
  number: { wall: { gap: X } },
  'number with a unit': { wall: { gap: '4px' } },
  'not a number': { wall: { gap: Number.NaN } },
  weight: { type: { weight: X } },
  'color with a rule': ground(`red${X}`),
  'color with a style tag': ground('</style><script>'),
  'color with two values': ground('rgb(0,0,0),url(x)'),
  'color with an open bracket': ground('url(x'),
  'color with a comment': ground('red}/*'),
  'color with an open quote': ground('"a'),
  'color with a backslash': ground('a\\'),
  'color with an unquoted url': ground('var(--tk-x,url(a");}body{display:none}"))'),
  'color none': ground('none'),
  'color inherit': ground('inherit'),
  'variable with an unquoted url': vars('url(a");}body{display:none}")'),
  'variable with an unquoted url in capitals': vars('URL( a");}body{display:none}")'),
  ...Object.fromEntries(
    ['\u00a0', '\v', '\u2028', '\ufeff'].flatMap((space) => {
      const code = `U+${space.charCodeAt(0).toString(16).padStart(4, '0')}`;
      return [
        [`variable with ${code} before the quote of a url`, vars(`url(${space}"a);}body{display:none}x{y:")`)],
        [
          `color with ${code} before the quote of a url`,
          { page: { ...masonry.page, pick: `var(--tk-x,url(${space}"a());}body{display:none}x{y:("))` } },
        ],
      ];
    }),
  ),
  'variable with an open bracket': vars('['),
  'variable with crossed brackets': vars('(]'),
  'variable with a form feed in quotes': vars('"a\f;}body{display:none}"'),
  'variable with a line break in quotes': vars('"a\n;}body{display:none}"'),
  'variable with a carriage return in quotes': vars('"a\r;}body{display:none}"'),
  'variable with a backslash': vars('"\\"'),
  'variable with a comment': vars('red/*'),
  'variable with a style tag': vars('"</style>"'),
  'variable with a rule': vars(X),
  'variable with important': vars('red !important'),
  'variable that is empty': vars(' '),
  'variable that is a number': vars(5),
  'variable name with a rule': vars('red', '--tk-x:red;}body{display:none}--tk-y'),
  'variable name without the prefix': vars('red', 'color'),
  'variable name with a line break': vars('red', '--tk-x\n'),
  'theme name': { name: 'a"]{}x' },
  'theme name with a line break': { name: 'a\n' },
  'theme name that is empty': { name: '' },
  'font with a quote': { type: { font: ['a"b'] } },
  'font with a line break': { type: { font: ['a\nb'] } },
  'font with a backslash': { type: { font: ['a\\'] } },
  'font with a style tag': { type: { font: ['</style>'] } },
  'font variable with more text': { type: { font: ['var(--x)"'] } },
  'no fonts': { type: { font: [] } },
  'fonts as text': { type: { font: X } },
};

const HARMLESS: Record<string, object> = {
  'font with an apostrophe': { type: { font: ["O'Neil"] } },
  'font variable': { type: { font: ['var(--font-geist)'] } },
  'font with a rule, which stays in quotes': { type: { font: ['a;}x{y:'] } },
  'unknown field': { wall: { gpa: 3, [X]: X } },
  'unknown color name': ground('blurple'),
  'negative number': { wall: { gap: -4 } },
  'tone with a rule': { tones: { [`a"]){}${X}`]: { ink: 'red' } } },
  'quoted image': vars('url("a;b.png")'),
  'quoted image after spaces': vars('url( \t"a;b.png")'),
};

const theme = (change: object) => ({ ...masonry, ...change }) as ThemeDefinition;

describe('nothing in a theme can leave its declaration', () => {
  test.each(Object.entries(REFUSED))('%s is refused', (_name, change) => {
    expect(() => themeToCss(theme(change))).toThrow(/^tiles-kit: theme /);
    expect(() => compileTheme(theme(change))).toThrow(/^tiles-kit: theme /);
    if (!('name' in change)) expect(checkTheme(theme(change)).length).toBeGreaterThan(0);
  });

  test.each(Object.entries(HARMLESS))('%s is written safely', (_name, change) => {
    const css = themeToCss(theme(change));
    expect(css).not.toContain('display');
    const outside = css.replace(/"[^"\n]*"/g, '""');
    for (const line of outside.trimEnd().split('\n')) expect(line).toMatch(/^[^{}]+\{[^{}]+\}$/);
  });
});

test('the message names the place and the way out', () => {
  const clay = theme({ name: 'clay', tones: { a: { body: 'linear-gradient(red,blue)' } } });
  expect(() => themeToCss(clay)).toThrow(
    `tiles-kit: theme "clay", light, tones.a: body "linear-gradient(red,blue)" is not a color. Use { type: 'linear', stops: [...] } for a gradient, null for unset, [] for none, or vars for raw CSS`,
  );
});
