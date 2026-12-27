import { expect, test } from 'vitest';
import { extendTheme, keys, masonry, noon, pearl, presets, silence, tickets } from '@tiles-kit/themes';
import type { ResolvedFill } from '@tiles-kit/themes';
import { brushOf, regionOf, solidOf } from '../../src/components/surface/brush';
import { boxShadow, dropShadow, fade } from '../../src/components/theme/color';
import { themeValues } from '../../src/components/theme/skin';

const inputs = { mx: 0, my: 0, hue: 0 };
const INK = 'rgba(10, 20, 30, 1)';

test('every preset gives a skin for each tone and for no tone, in both modes', () => {
  for (const theme of Object.values(presets))
    for (const mode of ['light', 'dark'] as const) {
      const { plain, tones, page } = themeValues(theme, mode);
      expect(plain.ink, `${theme.name} ${mode}`).toBe(page.ink);
      for (const skin of [plain, ...Object.values(tones)])
        for (const color of [skin.ink, skin.muted, skin.on, skin.hot, skin.onHot, skin.button.on, skin.button.onHot])
          expect(color).toMatch(/^rgba\(\d+, \d+, \d+, [\d.]+\)$/);
    }
});

test('a theme is computed once for a mode', () => {
  expect(themeValues(masonry, 'dark')).toBe(themeValues(masonry, 'dark'));
  expect(themeValues(masonry, 'dark')).not.toBe(themeValues(masonry, 'light'));
});

test('the parts that resolveTheme leaves to the web are read too', () => {
  expect(themeValues(silence, 'light').plain.button.onHot).toBe('rgba(14, 14, 14, 1)');
  expect(themeValues(silence, 'light').plain.onHot).toBe('rgba(255, 255, 255, 1)');
  expect(themeValues(noon, 'light').tones.a.button.onHot).toBe('rgba(52, 18, 15, 1)');
  expect(themeValues(noon, 'light').tones.b.button.onHot).toBe('rgba(255, 255, 255, 1)');
  expect(solidOf(themeValues(noon, 'dark').tones.d.tint, inputs, INK)).toBe('rgba(0, 0, 0, 0.141)');
  expect(solidOf(themeValues(noon, 'light').tones.d.tint, inputs, INK)).toBe('rgba(10, 20, 30, 0.05)');
  expect(themeValues(keys, 'light').plain.field.shadow).toMatchObject([{ inset: true, dy: 4 }]);
  expect(themeValues(masonry, 'light').plain.field).toEqual({ fill: null, ink: null, shadow: null });
});

test('an extended theme keeps its own button color', () => {
  const own = extendTheme(silence, { name: 'own', common: { controls: { button: { onHot: '#ffff00' } } } });
  expect(themeValues(own, 'dark').tones.c.button.onHot).toBe('rgba(255, 255, 0, 1)');
});

test('a conic body becomes the flat look that the theme gives for motion', () => {
  expect(themeValues(pearl, 'light').tones.a.body[0]!.paint.type).toBe('linear');
});

test('a guest, a tile without a tone and a moving tile have their own look', () => {
  const { guests, tones, guest, tile, plain } = themeValues(presets.silicone, 'light');
  expect(guests.a.shadow).not.toEqual(tones.a.shadow);
  expect(themeValues(tickets, 'light').guests.a.body).toHaveLength(3);
  expect(guest.shadow).not.toEqual(tile.shadow);
  expect(plain.shadow).toEqual([]);
  const own = extendTheme(masonry, { name: 'own', tile: { body: '#112233' }, guest: { body: '#445566' } });
  const { tile: paper, guest: patch, plain: page } = themeValues(own, 'light');
  expect(solidOf(paper.body, inputs, INK)).toBe('rgba(17, 34, 51, 1)');
  expect(solidOf(patch.body, inputs, INK)).toBe('rgba(68, 85, 102, 1)');
  expect(page.body).toEqual([]);
  const flaps = themeValues(presets.flaps, 'light').tones.a;
  expect(flaps.moving.rim).toEqual([]);
  expect(flaps.moving.body).not.toEqual(flaps.body);
  expect(themeValues(masonry, 'light').tones.a.moving).toEqual({ body: null, rim: null, shadow: null });
  expect(themeValues(pearl, 'light').tones.a.conic!.some(({ paint }) => paint.type === 'conic')).toBe(true);
});

test('the shadow of the whole wall comes from the page of a theme', () => {
  const shadow = [{ dx: 0, dy: 6, color: '#000000' }];
  const own = extendTheme(masonry, { name: 'own', page: { shadow, moving: { shadow: [] } } });
  const { page } = themeValues(own, 'light');
  expect(page.shadow).toMatchObject([{ dy: 6 }]);
  expect(page.moving.shadow).toEqual([]);
  expect(themeValues(masonry, 'light').page).toMatchObject({ shadow: [], moving: { shadow: null } });
});

test('a linear gradient follows the angle of CSS', () => {
  const fill: ResolvedFill = {
    type: 'linear',
    angle: 90,
    repeat: false,
    stops: [
      { color: '#ff0000', at: 0 },
      { color: '#0000ff', at: { base: 0, pct: 100 } },
    ],
  };
  const brush = brushOf(fill, 200, 100, inputs, INK);
  expect(brush).toMatchObject({ type: 'linear', x1: 0, x2: 200, stops: [{ at: 0 }, { at: 1 }] });
  if (brush.type === 'linear') expect([brush.y1, brush.y2]).toEqual([expect.closeTo(50), expect.closeTo(50)]);
});

test('a clear stop takes the color of its neighbour', () => {
  const brush = brushOf(
    {
      type: 'linear',
      angle: 180,
      repeat: false,
      stops: [
        { color: '#ff0000', at: 0 },
        { color: '#00000000', at: { base: 0, pct: 100 } },
      ],
    },
    10,
    10,
    inputs,
    INK,
  );
  expect(brush).toMatchObject({ stops: [{ color: 'rgba(255, 0, 0, 1)' }, { color: 'rgba(255, 0, 0, 0)' }] });
});

test('a repeated gradient is written out, and a placed layer knows its place', () => {
  const guest = tickets.guest!.body as readonly unknown[];
  expect(guest).toHaveLength(3);
  const brush = brushOf(
    {
      type: 'linear',
      angle: 90,
      repeat: true,
      stops: [
        { color: '#ff0000', at: 0 },
        { color: '#0000ff', at: 12 },
      ],
    },
    120,
    3,
    inputs,
    INK,
  );
  expect(brush.type === 'linear' && brush.stops.length).toBe(20);
  const paint = { type: 'solid', color: '#ff0000' } as const;
  expect(regionOf({ paint, position: [{ base: 0, pct: 100 }, 4], size: [20, 10] }, 100, 50, inputs)).toEqual({
    x: 80,
    y: 4,
    w: 20,
    h: 10,
    tiled: true,
  });
});

test('hard shadows add up like chained drop-shadow filters, soft ones double their blur', () => {
  const drops = [
    { dx: 0, dy: 4, blur: 0, color: '#000000' },
    { dx: 0, dy: 4, blur: 0, color: '#000000' },
    { dx: 0, dy: 5, blur: 4, color: '#00000080' },
  ];
  expect(dropShadow(drops, inputs)).toEqual([
    '0px 4px 0px 0px rgba(0, 0, 0, 1)',
    '0px 8px 0px 0px rgba(0, 0, 0, 1)',
    '0px 13px 8px 0px rgba(0, 0, 0, 0.502)',
  ]);
  const box = { dx: 0, dy: 1, blur: 2, spread: 3, inset: true, color: { ink: 0.5 } };
  expect(boxShadow([box], inputs, INK)).toEqual(['inset 0px 1px 2px 3px rgba(10, 20, 30, 0.5)']);
  expect(fade(INK, 0.28)).toBe('rgba(10, 20, 30, 0.28)');
});
