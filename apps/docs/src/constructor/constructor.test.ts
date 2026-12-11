import { chromium } from 'playwright-core';
import type { Browser, Page } from 'playwright-core';
import { extendTheme, presets, themeToCss, baseCss } from '@tiles-kit/themes';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import {
  ALL_TOKENS,
  CONTROL_TOKENS,
  PAGE_TOKENS,
  TILE_TOKENS,
  TYPE_TOKENS,
  WALL_TOKENS,
  customTokens,
  placements,
} from '../demo/tokens';
import { THEME_NOTES } from '../demo/themes';
import { history } from './history';
import { cssDiff, jsonDiff, tsDiff } from './output';
import { paste } from './paste';
import { build, change, countChanges, decode, design, encode, overrides } from './state';
import type { Design } from './state';

const edited = (base: string): Design => {
  let state = design(base);
  state = change(state, { kind: 'vars', mode: 'light' }, '--tk-ground', '#123456');
  state = change(state, { kind: 'vars', mode: 'light' }, '--tk-hot', '#abcdef');
  state = change(state, { kind: 'vars', mode: 'light' }, '--tk-gap', '33px');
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
  for (const base of Object.keys(presets)) {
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
  const place = { kind: 'vars', mode: 'light' } as const;
  const state = change(change(design('noon'), place, '--tk-gap', '4px'), place, '--tk-gap', '22px');
  expect(countChanges(state)).toBe(0);
  expect(overrides(state)).toEqual({});
});

test('pasted CSS gives back the same state', () => {
  for (const base of Object.keys(presets)) {
    const css = themeToCss({ name: 'x', ...overrides(edited(base)) });
    expect(paste(design(base), css)).toMatchObject({ state: edited(base), skipped: [] });
  }
  const bare = paste(design(), '/* x */ --tk-gap: 4px; --tk-font: "A;B", serif; color: red');
  expect(bare.taken).toBe(1);
  expect(bare.skipped).toEqual(['--tk-font', 'color']);
});

test('code holds only the changes', () => {
  const state = change(design('noon'), { kind: 'vars', mode: 'light' }, '--tk-gap', '4px');
  expect(cssDiff(state)).toBe('[data-theme="noon"] {\n  --tk-gap: 4px;\n}\n');
  expect(JSON.parse(jsonDiff(state, 'mine'))).toEqual({ name: 'mine', vars: { '--tk-gap': '4px' } });
  expect(tsDiff(state, 'mine')).toContain(
    "extendTheme(presets.noon, {\n  name: 'mine',\n  vars: {\n    '--tk-gap': '4px',",
  );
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

  test.each(Object.keys(presets))('%s', async (name) => {
    const preset = presets[name]!;
    const state = edited(name);
    const whole = extendTheme(build(state), { name });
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
        `<style>${css}</style>${['light', 'dark'].map((mode) => `<div data-theme="${name}" data-mode="${mode}">${tiles}</div>`).join('')}`,
      );
      return page.evaluate(
        (list) =>
          [...document.querySelectorAll('[data-theme],[data-tile]')].map((el) =>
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
