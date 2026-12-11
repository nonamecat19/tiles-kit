import { expect, test } from 'vitest';
import { baseCss, extendTheme, presets, resolveTheme, themeToCss } from '../src/index';
import type { Preset } from '../src/index';

test('13 presets are plain JSON data', () => {
  expect(Object.keys(presets)).toHaveLength(13);
  for (const [name, preset] of Object.entries(presets)) {
    expect(preset.name).toBe(name);
    expect(JSON.parse(JSON.stringify(preset))).toEqual(preset);
    expect(themeToCss(preset) + baseCss()).not.toMatch(/var\(--(?!tk-)|[;{]--(?!tk-)/);
    for (const mode of ['light', 'dark'] as const) {
      const theme = resolveTheme(preset, mode);
      expect(JSON.parse(JSON.stringify(theme))).toEqual(theme);
    }
  }
});

test('a preset can be changed in part without touching the original', () => {
  const before = JSON.stringify(presets['tickets']);
  const mine = extendTheme(presets['tickets']!, {
    name: 'mine',
    vars: { '--tk-ground': '#102030', '--tk-gap': '4px' },
    tones: { a: { '--tk-paper': '#ff0000' } },
    dark: { vars: { '--tk-ground': '#000' } },
  });
  expect(JSON.stringify(presets['tickets'])).toBe(before);
  const light = resolveTheme(mine);
  expect(light.wall.gap).toBe(4);
  expect(light.page.ground).toBe('#102030');
  expect(light.tones.a.tile.body.at(-1)).toEqual({ paint: { type: 'solid', color: '#ff0000' } });
  expect(JSON.stringify(light.tones.a.tile.body[0])).toContain('#102030');
  expect(light.tones.b).not.toEqual(resolveTheme(presets['tickets']!).tones.a);
  expect(resolveTheme(mine, 'dark').page.ground).toBe('#000000');
  expect(themeToCss(mine)).toContain('[data-theme="mine"]');
});

test('hue drives the whole tone theme', () => {
  const at = (hue: string) => resolveTheme(extendTheme(presets['tone']!, { vars: { '--tk-hue': hue } }));
  expect(at('10').hue).toBe(10);
  expect(at('10').tones).toEqual(at('300').tones);
});

const own: Preset = {
  name: 'own',
  vars: {
    '--tk-ground': '#fff',
    '--tk-ink0': '#111',
    '--tk-ink': '#111',
    '--tk-hot': 'red',
    '--tk-onhot': '#fff',
    '--tk-pick': '#111',
  },
  tile: { '--tk-body': '#eee' },
};

test('a theme from scratch needs only a few variables', () => {
  expect(() => resolveTheme(own)).toThrow(/cannot read color "red" in --tk-hot/);
  const fixed = extendTheme(own, { vars: { '--tk-hot': '#f00' } });
  const t = resolveTheme(fixed, 'dark');
  expect(t.tones.d.guest.body).toEqual([{ paint: { type: 'solid', color: '#eeeeee' } }]);
  expect(t.wall.gap).toBe(12);
});

test('mistakes name the variable', () => {
  const base = extendTheme(own, { vars: { '--tk-hot': '#f00' } });
  const bad = (vars: Preset['vars']) => () => resolveTheme(extendTheme(base, { vars: vars! }));
  expect(bad({ '--tk-corner': 'soft' })).toThrow(/--tk-corner must be one of round, squircle, bevel/);
  expect(bad({ '--tk-gap': '1rem' })).toThrow(/cannot read unit "1rem" in --tk-gap/);
  expect(bad({ '--tk-pad': 'var(--tk-nope)' })).toThrow(/--tk-nope is not defined/);
  expect(bad({ '--tk-pad': 'var(--tk-pad)' })).toThrow(/refers to itself/);
  expect(() => resolveTheme({ name: 'empty' })).toThrow(/theme must set/);
});
