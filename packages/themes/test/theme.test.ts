import { expect, test } from 'vitest';
import { baseCss, evalColor, evalNum, extendTheme, presets, resolveTheme, themeToCss } from '../src/index';
import type { Mode, ResolvedDrop, ResolvedLayer, Rgba, ThemeDefinition, ThemeOverrides, Tone } from '../src/index';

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
  const before = JSON.stringify(presets.tickets);
  const mine = extendTheme(presets.tickets, {
    name: 'mine',
    wall: { gap: 4 },
    page: { ground: '#102030' },
    tones: { a: { vars: { '--tk-paper': '#ff0000' } } },
    dark: { page: { ground: '#000' } },
  });
  expect(JSON.stringify(presets.tickets)).toBe(before);
  const light = resolveTheme(mine);
  expect(light.wall.gap).toBe(4);
  expect(light.page.ground).toBe('#102030');
  expect(light.tones.a.tile.body.at(-1)).toEqual({ paint: { type: 'solid', color: '#ff0000' } });
  expect(JSON.stringify(light.tones.a.tile.body[0])).toContain('#102030');
  expect(light.tones.b).not.toEqual(resolveTheme(presets.tickets).tones.a);
  expect(resolveTheme(mine, 'dark').page.ground).toBe('#000000');
  expect(themeToCss(mine)).toContain('[data-theme="mine"]');
});

test('hue drives the whole tone theme', () => {
  const at = (hue: number) => resolveTheme(extendTheme(presets.tone, { name: 'tone', page: { hue } }));
  expect(at(10).hue).toBe(10);
  expect(at(10).tones).toEqual(at(300).tones);
});

const own: ThemeDefinition = {
  name: 'own',
  page: { ground: '#fff', ink: '#111', pick: '#111' },
  common: { ink: '#111', hot: 'red', onHot: '#fff' },
  tile: { body: '#eee' },
};
const mine = (overrides: Omit<ThemeOverrides, 'name'>) => extendTheme(own, { name: 'own', ...overrides });

test('a theme from scratch needs only a few fields', () => {
  expect(() => resolveTheme(own)).toThrow('tiles-kit: theme "own", light, root: hot cannot read color "red"');
  const t = resolveTheme(mine({ common: { hot: '#f00' } }), 'dark');
  expect(t.tones.d.guest.body).toEqual([{ paint: { type: 'solid', color: '#eeeeee' } }]);
  expect(t.wall.gap).toBe(12);
});

test('mistakes name the field', () => {
  const bad = (overrides: object) => () =>
    resolveTheme(extendTheme(mine({ common: { hot: '#f00' } }), { name: 'own', ...overrides }));
  expect(bad({ wall: { corner: 'soft' } })).toThrow(/wall\.corner must be one of round, squircle, bevel/);
  expect(bad({ wall: { gap: '1rem' } })).toThrow(/wall\.gap needs a number, got "1rem"/);
  expect(bad({ common: { hot: 'var(--tk-nope)' } })).toThrow(/hot variable --tk-nope is not defined/);
  expect(bad({ common: { hot: 'var(--tk-hot)' } })).toThrow(/hot variable --tk-hot refers to itself/);
  expect(bad({ common: { vars: { '--tk-pad': '22px' } } })).toThrow(/pad is raw CSS, which only a browser can read/);
  expect(() => resolveTheme({ name: 'empty' } as ThemeDefinition)).toThrow(/must be set/);
  expect(() => resolveTheme({ ...presets.masonry, tones: {} })).toThrow(
    'theme "masonry", light, tones.a: ink must be set',
  );
});

const TONES: Tone[] = ['a', 'b', 'c', 'd'];
const MODES: Mode[] = ['light', 'dark'];
const STILL = { mx: 0, my: 0, hue: 0 };
const alpha = (shadows: ResolvedDrop[]) => Math.max(0, ...shadows.map((s) => evalColor(s.color, STILL)[3]));
const reach = (shadow: ResolvedDrop) => Math.hypot(evalNum(shadow.dx, STILL), evalNum(shadow.dy, STILL));

const mean = (layers: ResolvedLayer[]): Rgba => {
  const paint = layers.at(-1)!.paint;
  const colors = (paint.type === 'solid' ? [paint] : paint.stops).map((s) => evalColor(s.color, STILL));
  return [0, 1, 2, 3].map((k) => colors.reduce((sum, c) => sum + c[k]!, 0) / colors.length) as Rgba;
};

test('in motion a preset keeps its colors and never loses a shadow', () => {
  for (const preset of Object.values(presets)) {
    for (const mode of MODES) {
      const { page, tones } = resolveTheme(preset, mode);
      if (page.moving.shadow) expect([page.moving.shadow.length, page.moving.shadow[0]!.blur]).toEqual([1, 0]);
      expect(alpha(page.moving.shadow ?? page.shadow) > 0, `${preset.name} ${mode} wall`).toBe(alpha(page.shadow) > 0);
      for (const tone of TONES) {
        for (const kind of ['tile', 'guest'] as const) {
          const { body, shadow, moving } = tones[tone][kind];
          const where = `${preset.name} ${mode} ${tone} ${kind}`;
          expect(alpha(moving.shadow ?? shadow) > 0, `${where} shadow`).toBe(alpha(shadow) > 0);
          if (moving.shadow) {
            expect([moving.shadow.length, moving.shadow[0]!.blur], where).toEqual([1, 0]);
            const farthest = shadow.reduce((sum, s) => sum + reach(s), 0);
            expect(reach(moving.shadow[0]!), where).toBeLessThanOrEqual(farthest);
          }
          if (moving.body) {
            const [a, b] = [mean(body), mean(moving.body)];
            expect(Math.max(...a.map((v, k) => Math.abs(v - b[k]!))), `${where} body`).toBeLessThan(0.15);
          }
        }
      }
    }
  }
});

test('changing a value of a preset drops the motion value made for the old one', () => {
  const mine = extendTheme(presets.device, {
    name: 'mine',
    tile: { shadow: [] },
    tones: { b: { body: '#00f' }, c: { body: '#eee', moving: { body: '#ddd' } } },
    dark: { tones: { d: { body: '#111' } } },
  });
  const light = resolveTheme(mine).tones;
  expect(light.a.tile.moving.shadow).toBeNull();
  expect(light.b.tile.moving.body).toBeNull();
  expect(light.c.tile.moving.body).toEqual([{ paint: { type: 'solid', color: '#dddddd' } }]);
  expect(light.d.tile.moving.body).not.toBeNull();
  expect(resolveTheme(mine, 'dark').tones.d.tile.moving.body).toBeNull();
  expect(themeToCss(mine)).toContain(
    '--tk-body:#00f;--tk-rim:linear-gradient(rgba(255,255,255,.5),rgba(0,0,0,.2));--tk-move-body:initial',
  );
  const plain = extendTheme(presets.masonry, { name: 'plain', tones: { a: { body: '#00f' } } });
  expect(JSON.stringify(plain)).not.toContain('moving');
});

test('motion values are checked like the others', () => {
  const bad = (overrides: object) => () =>
    resolveTheme(extendTheme(mine({ common: { hot: '#f00' } }), { name: 'own', ...overrides }));
  expect(bad({ tile: { moving: { body: 'blue-ish' } } })).toThrow(/moving\.body "blue-ish" is not a color/);
  expect(bad({ tile: { moving: { rim: 'blue-ish' } } })).toThrow(/moving\.rim "blue-ish" is not a color/);
  expect(bad({ tile: { moving: { shadow: '0 2px 0 #000' } } })).toThrow(/moving\.shadow/);
  expect(bad({ page: { moving: { shadow: '0 2px 0 #000' } } })).toThrow(/page\.moving\.shadow/);
  const fine = resolveTheme(mine({ common: { hot: '#f00' } }));
  expect(fine.tones.a.tile.moving).toEqual({ body: null, rim: null, shadow: null });
  expect(fine.page.moving.shadow).toBeNull();
});
