import { chromium } from 'playwright-core';
import type { Browser, Page } from 'playwright-core';
import { baseCss, checkTheme, presets, themeToCss } from '@tiles-kit/themes';
import type { ThemeDefinition, ThemeName } from '@tiles-kit/themes';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import {
  ALL_TOKENS,
  CONTROL_TOKENS,
  PAGE_TOKENS,
  TILE_TOKENS,
  TYPE_TOKENS,
  THEME_NOTES,
  WALL_TOKENS,
  customTokens,
  placements,
} from '../reference/index.ts';
import { history } from './history.ts';
import { cssDiff, jsonDiff, tsDiff } from './output.ts';
import { paste } from './paste.ts';
import { overrides } from './overrides.ts';
import { build, change, countChanges, decode, design, encode } from './state.ts';
import type { Design } from './state.ts';

const NAMES = Object.keys(presets) as ThemeName[];

const edited = (base: ThemeName): Design => {
  let state = design(base);
  state = change(state, { kind: 'root', mode: 'light' }, '--tk-ground', '#123456');
  state = change(state, { kind: 'root', mode: 'light' }, '--tk-hot', '#abcdef');
  state = change(state, { kind: 'root', mode: 'light' }, '--tk-error', '#fedcba');
  state = change(state, { kind: 'root', mode: 'dark' }, '--tk-onerror', '#0a0b0c');
  state = change(state, { kind: 'root', mode: 'light' }, '--tk-gap', '33px');
  state = change(state, { kind: 'tile', mode: 'light' }, '--tk-rim', 'none');
  state = change(state, { kind: 'tones', mode: 'light', tone: 'a' }, '--tk-body', '#010203');
  state = change(state, { kind: 'tones', mode: 'light', tone: 'c' }, '--tk-ink', '#040506');
  state = change(state, { kind: 'guest', mode: 'light' }, '--tk-shadow', 'none');
  state = change(state, { kind: 'tones', mode: 'dark', tone: 'b' }, '--tk-body', '#070809');
  return state;
};

test('every token of every preset is in the reference or listed as a custom one', () => {
  const groups = [WALL_TOKENS, PAGE_TOKENS, TYPE_TOKENS, TILE_TOKENS, CONTROL_TOKENS];
  expect(Object.keys(ALL_TOKENS)).toHaveLength(groups.reduce((n, g) => n + Object.keys(g).length, 0));
  const base = [...baseCss().matchAll(/(--tk-[a-z0-9-]+):/g)].map((m) => m[1]!);
  expect(base.filter((name) => !(name.replace('--tk-root-', '--tk-') in ALL_TOKENS))).toEqual([]);
  for (const preset of Object.values(presets)) {
    const all = placements(preset).flatMap(({ vars }) => Object.keys(vars));
    const custom = customTokens(preset);
    expect(all.filter((name) => !(name in ALL_TOKENS) && !custom.includes(name))).toEqual([]);
  }
  expect(Object.keys(THEME_NOTES).sort()).toEqual(Object.keys(presets).sort());
});

test('state survives the address', () => {
  for (const base of NAMES) {
    const text = encode(edited(base));
    expect(text).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decode(text)).toEqual(edited(base));
  }
  expect(encode(design())).toBe('');
  expect(decode('%%%')).toEqual(design());
});

test('a shared state cannot carry foreign CSS', () => {
  const raw = (vars: object) => btoa(JSON.stringify(['masonry', { vars }, {}]));
  expect(
    decode(raw({ '--tk-ground': 'red}*{color:red', '--tk-ink': 'url(https://x.y)', color: 'red', '--tk-gap': '4px' }))
      .light,
  ).toEqual({ vars: { '--tk-gap': '4px' } });
  expect(decode(btoa(JSON.stringify(['__proto__', {}, {}])))).toEqual(design());
});

test('returning to the preset value leaves no change', () => {
  const place = { kind: 'root', mode: 'light' } as const;
  const state = change(change(design('noon'), place, '--tk-gap', '4px'), place, '--tk-gap', '22px');
  expect(countChanges(state)).toBe(0);
  expect(overrides(state, 'x')).toEqual({ name: 'x' });
});

test('pasted CSS gives back the same state', () => {
  for (const base of NAMES) {
    const css = themeToCss(overrides(edited(base), 'x') as ThemeDefinition);
    expect(paste(design(base), css)).toMatchObject({ state: edited(base), skipped: [] });
  }
  const bare = paste(design(), '/* x */ --tk-gap: 4px; --tk-font: "A;B", serif; color: red');
  expect(bare.taken).toBe(1);
  expect(bare.skipped).toEqual(['--tk-font', 'color']);
});

test('code holds only the changes', () => {
  const state = change(design('noon'), { kind: 'root', mode: 'light' }, '--tk-gap', '4px');
  expect(cssDiff(state)).toBe('[data-theme="noon"] {\n  --tk-gap: 4px;\n}\n');
  expect(JSON.parse(jsonDiff(state, 'mine'))).toEqual({ name: 'mine', wall: { gap: 4 } });
  expect(tsDiff(state, 'mine')).toContain(
    "import { extendTheme, noon } from 'tiles-kit/themes';\nimport type { ThemeDefinition } from 'tiles-kit/themes';\n\nexport const theme: ThemeDefinition = extendTheme(noon, {\n  name: 'mine',\n  wall: { gap: 4 },\n});",
  );
});

test('values become fields of the theme, and the rest goes to vars', () => {
  const gradient = 'linear-gradient(90deg, #ffffff, #000000)';
  let state = design('noon');
  for (const [name, value] of [
    ['--tk-r', '12.50px'],
    ['--tk-corner', 'bevel'],
    ['--tk-ground', '#123456'],
    ['--tk-body', gradient],
    ['--tk-shadow', 'none'],
    ['--tk-mine', '3px'],
  ] as const)
    state = change(state, { kind: 'root', mode: 'light' }, name, value);
  state = change(state, { kind: 'guestTones', mode: 'dark', tone: 'd' }, '--tk-ink', '#ffffff');
  expect(overrides(state, 'mine')).toEqual({
    name: 'mine',
    wall: { r: 12.5, corner: 'bevel' },
    page: { ground: '#123456' },
    common: { shadow: [], vars: { '--tk-body': gradient, '--tk-mine': '3px' } },
    dark: { guestTones: { d: { ink: '#ffffff' } } },
  });
  expect(checkTheme(build(state)).map(({ token }) => token)).toContain('--tk-body');
});

test('status colors become fields of the theme', () => {
  let state = design('silence');
  state = change(state, { kind: 'root', mode: 'light' }, '--tk-done', '#00aa00');
  state = change(state, { kind: 'root', mode: 'dark' }, '--tk-onwarning', '#111111');
  expect(overrides(state, 'mine')).toEqual({
    name: 'mine',
    common: { status: { done: '#00aa00' } },
    dark: { common: { status: { onWarning: '#111111' } } },
  });
  expect(checkTheme(build(state))).toEqual([]);
});

test('undo joins one drag into one step', () => {
  const h = history(0);
  h.put(1, 'gap');
  h.put(2, 'gap');
  h.close();
  h.put(3, 'gap');
  h.undo();
  expect(h.now).toBe(2);
  h.undo();
  expect(h.now).toBe(0);
  h.redo();
  expect(h.now).toBe(2);
});

describe('CSS changes placed after the preset equal the extended theme', () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await chromium.launch(process.env['CHROMIUM'] ? { executablePath: process.env['CHROMIUM'] } : {});
    page = await browser.newPage();
  });
  afterAll(() => browser.close());

  test.each(NAMES)('%s', async (name) => {
    const preset = presets[name];
    const state = edited(name);
    const whole = build(state);
    const names = [
      ...new Set([...placements(whole).flatMap(({ vars }) => Object.keys(vars)), ...Object.keys(ALL_TOKENS)]),
    ];
    const read = async (css: string) => {
      const tiles = ['a', 'b', 'c', 'd']
        .flatMap((tone) => [
          `<i data-tile data-tone="${tone}"></i>`,
          `<i data-tile data-slot="x" data-tone="${tone}"></i>`,
        ])
        .join('');
      await page.setContent(
        `<style>${css}</style>${['light', 'dark'].map((mode) => `<div data-theme="${name}" data-mode="${mode}">${tiles}<b data-tk></b></div>`).join('')}`,
      );
      return page.evaluate(
        (list) =>
          [...document.querySelectorAll('[data-theme],[data-tile],[data-tk]')].map((el) =>
            list.map((token) => `${token}: ${getComputedStyle(el).getPropertyValue(token).trim()}`),
          ),
        names,
      );
    };
    const a = await read(baseCss() + themeToCss(preset) + cssDiff(state));
    const b = await read(baseCss() + themeToCss(whole));
    expect(a).toEqual(b);
  });
});
