import { expect, test } from 'vitest';
import { baseCss, evalColor, evalNum, extendTheme, presets, resolveTheme, themeToCss } from '../src/index';
import type { DropShadow, FillLayer, Mode, Preset, Rgba, Tone } from '../src/index';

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

const TONES: Tone[] = ['a', 'b', 'c', 'd'];
const MODES: Mode[] = ['light', 'dark'];
const STILL = { mx: 0, my: 0, hue: 0 };
const alpha = (shadows: DropShadow[]) => Math.max(0, ...shadows.map((s) => evalColor(s.color, STILL)[3]));
const reach = (shadow: DropShadow) => Math.hypot(evalNum(shadow.dx, STILL), evalNum(shadow.dy, STILL));

const mean = (layers: FillLayer[]): Rgba => {
  const paint = layers.at(-1)!.paint;
  const colors = (paint.type === 'solid' ? [paint] : paint.stops).map((s) => evalColor(s.color, STILL));
  return [0, 1, 2, 3].map((k) => colors.reduce((sum, c) => sum + c[k]!, 0) / colors.length) as Rgba;
};

test('in motion a preset keeps its colors and never loses a shadow', () => {
  for (const preset of Object.values(presets)) {
    for (const mode of MODES) {
      const { page, tones } = resolveTheme(preset, mode);
      if (page.moveShadow) expect([page.moveShadow.length, page.moveShadow[0]!.blur]).toEqual([1, 0]);
      expect(alpha(page.moveShadow ?? page.shadow) > 0, `${preset.name} ${mode} wall`).toBe(alpha(page.shadow) > 0);
      for (const tone of TONES) {
        for (const kind of ['tile', 'guest'] as const) {
          const { body, shadow, move } = tones[tone][kind];
          const where = `${preset.name} ${mode} ${tone} ${kind}`;
          expect(alpha(move.shadow ?? shadow) > 0, `${where} shadow`).toBe(alpha(shadow) > 0);
          if (move.shadow) {
            expect([move.shadow.length, move.shadow[0]!.blur], where).toEqual([1, 0]);
            const farthest = shadow.reduce((sum, s) => sum + reach(s), 0);
            expect(reach(move.shadow[0]!), where).toBeLessThanOrEqual(farthest);
          }
          if (move.body) {
            const [a, b] = [mean(body), mean(move.body)];
            expect(Math.max(...a.map((v, k) => Math.abs(v - b[k]!))), `${where} body`).toBeLessThan(0.15);
          }
        }
      }
    }
  }
});

test('changing a value of a preset drops the motion value made for the old one', () => {
  const mine = extendTheme(presets['device']!, {
    name: 'mine',
    tile: { '--tk-shadow': 'none' },
    tones: { b: { '--tk-body': '#00f' }, c: { '--tk-body': '#eee', '--tk-move-body': '#ddd' } },
    dark: { tones: { d: { '--tk-body': '#111' } } },
  });
  const light = resolveTheme(mine).tones;
  expect(light.a.tile.move.shadow).toBeNull();
  expect(light.b.tile.move.body).toBeNull();
  expect(light.c.tile.move.body).toEqual([{ paint: { type: 'solid', color: '#dddddd' } }]);
  expect(light.d.tile.move.body).not.toBeNull();
  expect(resolveTheme(mine, 'dark').tones.d.tile.move.body).toBeNull();
  expect(themeToCss(mine)).toContain('--tk-body:#00f;--tk-move-body:initial');
  const plain = extendTheme(presets['masonry']!, { tones: { a: { '--tk-body': '#00f' } } });
  expect(JSON.stringify(plain)).not.toContain('--tk-move');
});

test('motion values are checked like the others', () => {
  const bad = (vars: Preset['vars'], tile: Preset['tile']) => () =>
    resolveTheme(extendTheme(own, { vars: { '--tk-hot': '#f00', ...vars }, tile: tile! }));
  expect(bad({}, { '--tk-move-body': 'blue-ish' })).toThrow(/in --tk-move-body/);
  expect(bad({}, { '--tk-move-rim': 'blue-ish' })).toThrow(/in --tk-move-rim/);
  expect(bad({}, { '--tk-move-shadow': '0 2px 0 #000' })).toThrow(/in --tk-move-shadow/);
  expect(bad({ '--tk-move-wall-shadow': '0 2px 0 #000' }, {})).toThrow(/in --tk-move-wall-shadow/);
  const fine = resolveTheme(extendTheme(own, { vars: { '--tk-hot': '#f00' } }));
  expect(fine.tones.a.tile.move).toEqual({ body: null, rim: null, shadow: null });
  expect(fine.page.moveShadow).toBeNull();
});
