import { describe, expect, test } from 'vitest';
import {
  THEME_FIELDS,
  baseCss,
  compileTheme,
  extendTheme,
  isThemeName,
  presets,
  themeRules,
  themeToCss,
  valueToCss,
} from '../src/index';
import type { ThemeDefinition } from '../src/index';

const { masonry } = presets;
const css = (path: string, value: unknown) =>
  valueToCss(
    THEME_FIELDS.find((field) => field.path === path)!,
    value,
  );

test('values become CSS', () => {
  expect(css('wall.gap', 0.5)).toBe('0.5px');
  expect(css('type.num.space', -0.06)).toBe('-0.06em');
  expect(css('press.seconds', 0.09)).toBe('0.09s');
  expect(css('wall.joint', 'gap')).toBe('gap');
  expect(css('wall.joint', 4)).toBe('4px');
  expect(css('controls.check.shown', true)).toBe('block');
  expect(css('light', false)).toBe('initial');
  expect(css('type.font', ["O'Neil", 'sans-serif', 'var(--font-geist)'])).toBe(`"O'Neil",sans-serif,var(--font-geist)`);
  expect(css('ink', { ink: 0.28 })).toBe('color-mix(in srgb,currentColor 28%,transparent)');
  expect(css('ink', { ink: 1 })).toBe('currentColor');
  expect(css('ink', { oklch: [0.6, 0.2, { hue: 1, base: 40 }, 0.5] })).toBe(
    'oklch(0.6 0.2 calc(40 + var(--tk-hue,0)) / 0.5)',
  );
  expect(css('body', null)).toBe('initial');
  expect(css('body', [])).toBe('none');
  expect(css('shadow', [])).toBe('none');
  expect(css('shadow', [{ dy: 2, blur: 3, color: '#000' }])).toBe('drop-shadow(0px 2px 3px #000)');
  expect(css('controls.thumb.shadow', [{ inset: true, dy: 1, color: '#000' }])).toBe('inset 0px 1px 0px 0px #000');
});

test('gradients become CSS', () => {
  expect(
    css('body', { type: 'linear', angle: { base: 210, mx: 70, my: 40 }, stops: ['#000', ['#fff', 0, '50%']] }),
  ).toBe('linear-gradient(calc(210deg + var(--tk-mx,0)*70deg + var(--tk-my,0)*40deg),#000,#fff 0px 50%)');
  expect(css('body', { type: 'conic', at: ['50%', 0], stops: ['#000', ['#fff', 90]], repeat: true })).toBe(
    'repeating-conic-gradient(at 50% 0px,#000,#fff 90deg)',
  );
  expect(
    css('body', {
      type: 'radial',
      shape: 'circle',
      size: [320],
      at: [{ pointer: 'x', rest: '20%' }, 0],
      stops: ['#000', '#fff'],
    }),
  ).toBe('radial-gradient(circle 320px at var(--tk-px,20%) 0px,#000,#fff)');
  expect(css('body', ['#00000080', { paint: 'red', size: [5, '50%'], tiled: false }, 'blue'])).toBe(
    'linear-gradient(#00000080,#00000080),linear-gradient(red,red) 0px 0px/5px 50% no-repeat,blue',
  );
});

test('rules come in cascade order, with tones a to d whatever the key order', () => {
  const theme: ThemeDefinition = {
    ...masonry,
    name: 'order',
    tile: { pad: 1 },
    tones: { d: { pad: 2 }, a: { pad: 3 } },
    guest: { pad: 4 },
    guestTones: { c: { pad: 5 }, b: { pad: 6 } },
    dark: { tones: { b: { pad: 7 } }, common: { pad: 8, vars: { '--tk-x': 'red' } } },
  };
  expect(themeRules(theme).map(({ place, selector }) => [...Object.values(place), selector].join(' '))).toEqual([
    'root light ',
    'tile light :where([data-tile],[data-tk])',
    'tones light a :where([data-tone="a"])',
    'tones light d :where([data-tone="d"])',
    'guest light :where([data-slot])',
    'guestTones light b :where([data-slot][data-tone="b"])',
    'guestTones light c :where([data-slot][data-tone="c"])',
    'root dark ',
    'tones dark b :where([data-tone="b"])',
  ]);
  expect(themeToCss(theme)).toContain(
    '[data-theme="order"]:where([data-mode="dark"]){--tk-pad:8px;--tk-x:red}\n[data-theme="order"]:where([data-mode="dark"]) :where([data-tone="b"]){--tk-pad:7px}\n',
  );
});

test('a themed page gets its height and colors from the base rules', () => {
  expect(baseCss()).toContain(':where([data-theme][data-page]){min-height:100vh;background:var(--tk-ground)');
});

describe('compileTheme', () => {
  test('scopes a theme by name and content', () => {
    const one = compileTheme(masonry);
    expect(compileTheme(masonry)).toBe(one);
    expect(one.scope).toMatch(/^masonry-[a-z0-9]+$/);
    expect(one.styles[0].css).toBe(baseCss());
    expect(one.styles[1]).toEqual({
      id: `tiles-kit-${one.scope}`,
      css: themeToCss(masonry).replaceAll('"masonry"', `"${one.scope}"`),
    });
    expect(compileTheme({ ...masonry }).scope).toBe(one.scope);
    const other = compileTheme(extendTheme(masonry, { name: 'masonry', wall: { gap: 6 } }));
    expect(other.scope).not.toBe(one.scope);
    expect(other.styles[0]).toBe(one.styles[0]);
  });

  test('refuses what is not a theme', () => {
    for (const wrong of [undefined, null, 'masonry', {}])
      expect(() => compileTheme(wrong as never)).toThrow(/tiles-kit: theme name "undefined" must use letters/);
  });
});

test('isThemeName knows the presets and nothing inherited', () => {
  expect(isThemeName('masonry')).toBe(true);
  for (const name of ['clay', 'constructor', '__proto__', '']) expect(isThemeName(name), name).toBe(false);
});
