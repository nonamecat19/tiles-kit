import { expect, test } from 'vitest';
import { checkTheme, extendTheme, presets, resolveTheme, themeRules } from '../src/index';
import type { ThemeDefinition, ThemeOverrides } from '../src/index';

const rules = (theme: ThemeDefinition) =>
  Object.fromEntries(
    themeRules(theme).map(({ place, vars }) => [
      [place.mode, place.kind, 'tone' in place ? place.tone : ''].join(' ').trim(),
      vars,
    ]),
  );
const base: ThemeDefinition = {
  name: 'base',
  page: { ground: '#fff', ink: '#111', pick: '#111', shadow: [{ dy: 1, color: '#000' }], moving: { shadow: [] } },
  common: { ink: '#111', hot: '#f00', onHot: '#fff', vars: { '--tk-gap': '1rem', '--tk-pad': '2em', '--tk-x': 'red' } },
  tile: { body: '#eee', rim: '#ddd', shadow: [], moving: { body: '#eee', rim: '#ddd', shadow: [] } },
  dark: { tile: { bodyAlt: '#333' } },
};
const extend = (overrides: Omit<ThemeOverrides, 'name'>) => extendTheme(base, { name: 'next', ...overrides });

test.each([
  ['body', { body: '#123' }, '--tk-move-body'],
  ['bodyAlt', { bodyAlt: '#123' }, '--tk-move-body'],
  ['rim', { rim: [] }, '--tk-move-rim'],
  ['shadow', { shadow: [] }, '--tk-move-shadow'],
  ['a body in vars', { vars: { '--tk-body': 'url("x.png")' } }, '--tk-move-body'],
] as const)('a new %s resets the look while moving, in every place and in dark', (_name, look, token) => {
  const next = rules(extend({ tile: look, tones: { b: look }, guest: look, dark: { tile: look } }));
  for (const place of ['light tile', 'light tones b', 'light guest', 'dark tile'])
    expect(next[place]![token], place).toBe('initial');
});

test('a new page shadow resets its moving look, also through vars', () => {
  expect(rules(extend({ page: { shadow: [] } }))['light root']!['--tk-move-wall-shadow']).toBe('initial');
  expect(
    rules(extend({ common: { vars: { '--tk-wall-shadow': 'none' } } }))['light root']!['--tk-move-wall-shadow'],
  ).toBe('initial');
});

test('a moving look that comes with the change is kept', () => {
  const next = rules(
    extend({ tile: { body: '#123', moving: { body: '#234' }, rim: '#345', vars: { '--tk-move-rim': 'none' } } }),
  );
  expect(next['light tile']).toMatchObject({ '--tk-move-body': '#234', '--tk-move-rim': 'none' });
});

test('a moving look set through vars of the base is reset too', () => {
  const raw = extendTheme(base, {
    name: 'raw',
    common: { vars: { '--tk-move-wall-shadow': 'none' } },
    tile: { vars: { '--tk-move-body': 'red' } },
  });
  const next = rules(extendTheme(raw, { name: 'next', page: { shadow: [] }, tile: { body: '#123' } }));
  expect(next['light tile']!['--tk-move-body']).toBe('initial');
  expect(next['light root']!['--tk-move-wall-shadow']).toBe('initial');
});

test('a field replaces the same variable in vars of the base', () => {
  const next = rules(extend({ wall: { gap: 6 }, common: { pad: 3 } }))['light root'];
  expect(next).toMatchObject({ '--tk-gap': '6px', '--tk-pad': '3px', '--tk-x': 'red' });
  expect(rules(extend({}))['light root']).toMatchObject({ '--tk-gap': '1rem', '--tk-pad': '2em' });
});

test('fields merge down to the leaves, arrays and gradients do not', () => {
  const next = extendTheme(presets.pearl, {
    name: 'mine',
    common: { controls: { thumb: { w: 10 } } },
    tile: { rim: { type: 'linear', stops: ['#000', '#fff'] } },
    dark: { page: { ground: '#010101' } },
  });
  expect(next.common.controls!.thumb).toEqual({ w: 10, h: 36, r: 18, fill: '#fff', x: -4 });
  expect(next.tile!.rim).toEqual({ type: 'linear', stops: ['#000', '#fff'] });
  expect(next.dark!.page).toEqual({ ground: '#010101', ink: '#F7F5FF', pick: '#F7F5FF' });
  expect(next.label).toBe('Pearl');
  expect(checkTheme(next)).toEqual([]);
});

test('undefined says nothing, null unsets', () => {
  const next = extend({ tile: { body: undefined, muted: null } });
  expect(rules(next)['light tile']).toMatchObject({
    '--tk-body': '#eee',
    '--tk-mu': 'initial',
    '--tk-move-body': '#eee',
  });
});

test('dark can be added to a theme without it', () => {
  const { dark: _dark, ...light } = base;
  const next = extendTheme(
    { ...light, common: { ink: '#111', hot: '#f00', onHot: '#fff' } },
    { name: 'next', dark: { page: { ground: '#000' } } },
  );
  expect(resolveTheme(next, 'dark').page.ground).toBe('#000000');
  expect(resolveTheme(next).page.ground).toBe('#ffffff');
});
