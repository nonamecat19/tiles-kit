import { expect, test } from 'vitest';
import { checkTheme, compileTheme, presets, resolveTheme, themeToCss } from '../src/index';
import type { ThemeDefinition } from '../src/index';

const { masonry } = presets;
const check = (change: object) =>
  checkTheme({ ...masonry, ...change } as ThemeDefinition).map(
    ({ mode, place, path, token, message }) =>
      `${mode} ${place.kind}${'tone' in place ? `.${place.tone}` : ''} | ${path} | ${token} | ${message}`,
  );

test.each(Object.values(presets))('$name has no problems', (theme) => {
  expect(checkTheme(theme)).toEqual([]);
});

test('all problems are listed once, with their place', () => {
  const change = {
    wall: { gpa: 4, corner: 'bevl', gap: Number.NaN },
    common: {
      hot: 'tomato',
      onHot: '#fff',
      vars: { '--tk-body': 'url("x.png")' },
      controls: { trak: {}, thumb: { w: 'x' } },
    },
    tones: { a: { body: 'var(--tk-nope)', ink: 'var(--tk-ink)', wall: { gap: 2 } }, z: {} },
    type: { font: ['var(--font-geist)'] },
    dark: { name: 'x', tones: {} },
  };
  expect(check(change)).toEqual([
    'light root | wall.gpa | null | is not a field of a theme',
    'light root | controls.trak | null | is not a field of a theme',
    'light tones.a | wall | null | is not a field of a theme',
    'light root | tones.z | null | is not a field of a theme',
    'light root | wall.gap | --tk-gap | needs a number, got NaN',
    'light root | wall.corner | --tk-corner | must be one of round, squircle, bevel, got "bevl"',
    'light root | controls.thumb.w | --tk-thumb-w | needs a number, got "x"',
    'light root | type.font | --tk-font | refers to a variable that only a browser can read',
    'light root | hot | --tk-hot | cannot read color "tomato"',
    'light root | body | --tk-body | is raw CSS, which only a browser can read',
    'light tones.a | body | --tk-body | variable --tk-nope is not defined',
    'light tones.a | ink | --tk-ink | variable --tk-ink refers to itself',
    'dark root | name | null | is not a field of a theme',
  ]);
});

test('a fault in dark carries that mode, a missing value is named once', () => {
  expect(check({ dark: { wall: { gap: 'x' } } })).toEqual([
    'dark root | wall.gap | --tk-gap | needs a number, got "x"',
  ]);
  expect(check({ tones: {}, dark: undefined })).toEqual(['light tones.a | ink | --tk-ink | must be set']);
});

test('parts of a wrong kind are listed, not thrown', () => {
  expect(check({ tile: 'red', wall: 5, common: { ...masonry.common, vars: { '--tk-x': 5 } } })).toEqual([
    'light root | wall | null | is not a field of a theme',
    'light tile | tile | null | is not a field of a theme',
    'light root | vars.--tk-x | --tk-x | 5 cannot stand in a CSS declaration',
  ]);
});

test('an invalid name throws', () => {
  expect(() => checkTheme({ ...masonry, name: 'a b' })).toThrow(/tiles-kit: theme name "a b" must use letters/);
});

test('resolveTheme throws the first problem and ignores unknown fields', () => {
  const theme = { ...masonry, wall: { gpa: 4 }, common: { ...masonry.common, hot: 'tomato' } } as ThemeDefinition;
  expect(() => resolveTheme(theme)).toThrow('tiles-kit: theme "masonry", light, root: hot cannot read color "tomato"');
  expect(resolveTheme({ ...masonry, wall: { gpa: 4 } } as ThemeDefinition).wall.gap).toBe(12);
});

test('a problem behind a variable is not hidden', () => {
  const theme = {
    ...masonry,
    common: { ...masonry.common, muted: 'tomato', vars: { '--tk-x': 'var(--tk-mu)' } },
  } as ThemeDefinition;
  expect(() => resolveTheme(theme)).toThrow('light, root: muted cannot read color "tomato"');
});

test('shadows and oklch of a wrong shape are explained', () => {
  const list = "needs a list of shadows like [{ dy: 2, blur: 4, color: '#000' }], got ";
  const oklch = 'needs oklch as [lightness, chroma, hue] or [lightness, chroma, hue, alpha], got ';
  const thumb = (shadow: unknown) => ({ common: { ...masonry.common, controls: { thumb: { shadow } } } });
  expect(check({ tile: { shadow: '0 1px 2px red' } })).toEqual([
    `light tile | shadow | --tk-shadow | ${list}"0 1px 2px red"`,
  ]);
  expect(check({ tile: { shadow: { dy: 1, color: 'red' } } })[0]).toContain(`${list}{"dy":1,"color":"red"}`);
  expect(check({ tile: { shadow: [null] } })[0]).toContain(`${list}[null]`);
  expect(check(thumb('none'))[0]).toContain(`${list}"none"`);
  for (const wrong of [{}, '0.5 0.1 200', [0.5], [1, 0, 0, 1, 1], null])
    expect(check({ tile: { ink: { oklch: wrong } } })[0]).toContain(`${oklch}${JSON.stringify(wrong)}`);
});

test.each(['masonry', undefined, null])('%s in place of a theme is named', (wrong) => {
  for (const run of [checkTheme, resolveTheme, compileTheme, themeToCss])
    expect(() => run(wrong as never)).toThrow(`Got ${JSON.stringify(wrong)} instead of a theme object`);
});
