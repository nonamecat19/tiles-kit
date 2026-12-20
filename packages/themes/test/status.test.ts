import { expect, test } from 'vitest';
import {
  TONES,
  baseCss,
  checkTheme,
  evalColor,
  extendTheme,
  presets,
  resolveTheme,
  themeDefaults,
  themeRules,
} from '../src/index';
import type { ResolvedColor, Rgba, StatusKind, ThemeDefinition } from '../src/index';

type Triple = readonly [number, number, number];
type Matrix = readonly [Triple, Triple, Triple];

const KINDS = ['done', 'warning', 'error'] as const satisfies readonly StatusKind[];
const PAIRS = [
  ['done', 'warning'],
  ['done', 'error'],
  ['warning', 'error'],
] as const;
const HUES: Record<StatusKind, readonly [from: number, to: number]> = {
  done: [140, 180],
  warning: [65, 105],
  error: [10, 40],
};
const SIGHTS: Record<'usual' | 'deuteranopia' | 'protanopia', { matrix: Matrix; least: number }> = {
  usual: {
    matrix: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
    least: 0.18,
  },
  deuteranopia: {
    matrix: [
      [0.367322, 0.860646, -0.227968],
      [0.280085, 0.672501, 0.047413],
      [-0.01182, 0.04294, 0.968881],
    ],
    least: 0.1,
  },
  protanopia: {
    matrix: [
      [0.152286, 1.052583, -0.204868],
      [0.114503, 0.786281, 0.099216],
      [-0.003882, -0.048116, 1.051998],
    ],
    least: 0.1,
  },
};

const rgba = (color: ResolvedColor): Rgba => evalColor(color, { mx: 0, my: 0, hue: 0 });
const linear = (color: ResolvedColor): Triple => {
  const [r, g, b] = rgba(color).map((v) =>
    v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
  ) as unknown as Rgba;
  return [r, g, b];
};
const dot = (row: Triple, [r, g, b]: Triple) => row[0] * r + row[1] * g + row[2] * b;
const luminance = (color: ResolvedColor) => dot([0.2126, 0.7152, 0.0722], linear(color));
const contrast = (one: ResolvedColor, two: ResolvedColor) => {
  const [low, high] = [luminance(one), luminance(two)].sort((x, y) => x - y) as [number, number];
  return (high + 0.05) / (low + 0.05);
};
const oklab = (color: ResolvedColor, matrix: Matrix): Triple => {
  const seen = matrix.map((row) => Math.min(1, Math.max(0, dot(row, linear(color))))) as unknown as Triple;
  const cone = (row: Triple) => Math.cbrt(dot(row, seen));
  const cones: Triple = [
    cone([0.4122214708, 0.5363325363, 0.0514459929]),
    cone([0.2119034982, 0.6806995451, 0.1073969566]),
    cone([0.0883024619, 0.2817188376, 0.6299787005]),
  ];
  return [
    dot([0.2104542553, 0.793617785, -0.0040720468], cones),
    dot([1.9779984951, -2.428592205, 0.4505937099], cones),
    dot([0.0259040371, 0.7827717662, -0.808675766], cones),
  ];
};
const distance = (one: ResolvedColor, two: ResolvedColor, matrix: Matrix) => {
  const [a, b] = [oklab(one, matrix), oklab(two, matrix)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
};
const hueOf = (color: ResolvedColor) => {
  const [, a, b] = oklab(color, SIGHTS.usual.matrix);
  return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
};

const own: ThemeDefinition = {
  name: 'own',
  page: { ground: '#fff', ink: '#111', pick: '#111' },
  common: { ink: '#111', hot: '#00f', onHot: '#fff' },
};
const places = (theme: ThemeDefinition) =>
  (['light', 'dark'] as const).flatMap((mode) =>
    TONES.flatMap((tone) =>
      (['tile', 'guest'] as const).map((kind) => ({
        where: `${theme.name} ${mode} ${tone} ${kind}`,
        status: resolveTheme(theme, mode).tones[tone][kind].status,
      })),
    ),
  );

test.each([own, ...Object.values(presets)])('$name: text on every status fill has a contrast of 4.5', (theme) => {
  for (const { where, status } of places(theme))
    for (const kind of KINDS) {
      const { fill, on } = status[kind];
      expect([rgba(fill)[3], rgba(on)[3]], `${where} ${kind}`).toEqual([1, 1]);
      expect(contrast(fill, on), `${where} ${kind}`).toBeGreaterThanOrEqual(4.5);
    }
});

test.each([own, ...Object.values(presets)])('$name: the fills read as green, amber and red', (theme) => {
  for (const { where, status } of places(theme))
    for (const kind of KINDS) {
      const hue = hueOf(status[kind].fill);
      expect(hue, `${where} ${kind}`).toBeGreaterThan(HUES[kind][0]);
      expect(hue, `${where} ${kind}`).toBeLessThan(HUES[kind][1]);
    }
});

test.each([own, ...Object.values(presets)])('$name: the fills differ, also for color blind people', (theme) => {
  for (const { where, status } of places(theme))
    for (const [sight, { matrix, least }] of Object.entries(SIGHTS))
      for (const [one, two] of PAIRS)
        expect(distance(status[one].fill, status[two].fill, matrix), `${where} ${sight} ${one} ${two}`).toBeGreaterThan(
          least,
        );
});

test('a theme without status colors gets the usual ones', () => {
  const { status } = resolveTheme(own).tones.a.tile;
  const usual = themeDefaults.common!.status!;
  expect(status).toEqual({
    done: { fill: (usual.done as string).toLowerCase(), on: (usual.onDone as string).toLowerCase() },
    warning: { fill: (usual.warning as string).toLowerCase(), on: (usual.onWarning as string).toLowerCase() },
    error: { fill: (usual.error as string).toLowerCase(), on: (usual.onError as string).toLowerCase() },
  });
});

test('a status color can be changed alone, for one tone and one mode', () => {
  const mine = extendTheme(presets.masonry, {
    name: 'mine',
    common: { status: { error: '#aa0000' } },
    dark: { tones: { b: { status: { done: '#00aa00' } } } },
  });
  const [was, light, dark] = [resolveTheme(presets.masonry), resolveTheme(mine), resolveTheme(mine, 'dark')];
  expect(light.tones.a.tile.status).toEqual({
    ...was.tones.a.tile.status,
    error: { ...was.tones.a.tile.status.error, fill: '#aa0000' },
  });
  expect(dark.tones.b.guest.status.done.fill).toBe('#00aa00');
  expect(dark.tones.a.tile.status).toEqual(resolveTheme(presets.masonry, 'dark').tones.a.tile.status);
  expect(checkTheme(mine)).toEqual([]);
  expect(themeRules(mine)[0]!.vars).toMatchObject({ '--tk-error': '#aa0000', '--tk-onerror': '#FFFFFF' });
});

test('mistakes in status colors are named', () => {
  const status = { info: '#00f', error: 'tomato', done: { type: 'linear', stops: ['#000', '#fff'] } };
  const wrong = { ...own, common: { ...own.common, status } } as unknown as ThemeDefinition;
  expect(checkTheme(wrong).map(({ path, token }) => [path, token])).toEqual([
    ['status.info', null],
    ['status.done', '--tk-done'],
    ['status.error', '--tk-error'],
  ]);
});

test('a tone inside a tone starts from the status colors of the theme', () => {
  for (const name of ['done', 'ondone', 'warning', 'onwarning', 'error', 'onerror'])
    expect(baseCss()).toContain(`--tk-${name}:var(--tk-root-${name})`);
});
