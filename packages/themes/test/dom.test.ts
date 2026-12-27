import { fileURLToPath } from 'node:url';
import type { Browser, Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { build } from 'vite';
import { BROWSERS, launch } from './browsers';
import type * as entry from './dom.entry';

declare const K: typeof entry;

const bundle = async (): Promise<string> => {
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      target: 'es2022',
      lib: {
        entry: fileURLToPath(new URL('./dom.entry.ts', import.meta.url)),
        name: 'K',
        formats: ['iife'],
        fileName: () => 'k.js',
      },
    },
  });
  return ((Array.isArray(out) ? out[0] : out) as { output: { code: string }[] }).output[0]!.code;
};

describe.each(BROWSERS)('%s', (name) => {
  let browser: Browser;
  let page: Page;
  let code: string;
  beforeAll(async () => {
    [browser, code] = await Promise.all([launch(name), bundle()]);
  });
  afterAll(() => browser.close());
  beforeEach(async () => {
    page = await browser.newPage();
    await page.setContent('<!doctype html><body><div id="a" data-theme="old" data-page="x"></div><div id="b"></div>');
    await page.addScriptTag({ content: code });
  });
  afterEach(() => page.close());

  test('two elements share the sheets of one theme, destroy() leaves nothing', async () => {
    const got = await page.evaluate(() => {
      const el = (id: string) => document.getElementById(id)!;
      const gap = (id: string) => getComputedStyle(el(id)).getPropertyValue('--tk-gap');
      const count = () => document.adoptedStyleSheets.length;
      const attributes = (id: string) =>
        ['data-theme', 'data-mode', 'data-page'].map((key) => el(id).getAttribute(key));
      const a = K.applyTheme('#a', { theme: K.masonry, mode: 'dark', page: true });
      const first = { count: count(), attributes: attributes('a'), height: el('a').getBoundingClientRect().height };
      const b = K.applyTheme(el('b'), { theme: K.masonry });
      const both = { count: count(), gaps: [gap('a'), gap('b')], attributes: attributes('b') };
      const same = K.applyTheme(el('a'), { theme: K.masonry }) === a && a.element === el('a');
      b.set({ theme: K.flaps });
      const split = { count: count(), gaps: [gap('a'), gap('b')] };
      a.destroy();
      const one = { count: count(), gaps: [gap('a'), gap('b')], attributes: attributes('a') };
      a.set({ theme: K.masonry }).destroy();
      b.destroy();
      return {
        first,
        both,
        same,
        split,
        one,
        end: count(),
        last: attributes('b'),
        scope: K.compileTheme(K.masonry).scope,
        view: innerHeight,
      };
    });
    expect(got.first).toEqual({ count: 2, attributes: [got.scope, 'dark', ''], height: got.view });
    expect(got.both).toEqual({ count: 2, gaps: ['12px', '12px'], attributes: [got.scope, 'light', null] });
    expect(got.same).toBe(true);
    expect(got.split).toEqual({ count: 3, gaps: ['12px', '6px'] });
    expect(got.one).toEqual({ count: 2, gaps: ['', '6px'], attributes: ['old', null, 'x'] });
    expect(got.end).toBe(0);
    expect(got.last).toEqual([null, null, null]);
  });

  test('works in a shadow root and in a frame', async () => {
    const got = await page.evaluate(() => {
      const root = document.getElementById('b')!.attachShadow({ mode: 'open' });
      const inside = root.appendChild(document.createElement('div'));
      const shadow = K.applyTheme(inside, { theme: K.masonry });
      const frame = document.body.appendChild(document.createElement('iframe'));
      const other = frame.contentDocument!;
      const framed = K.applyTheme(other.body, { theme: K.flaps });
      const gaps = [
        getComputedStyle(inside).getPropertyValue('--tk-gap'),
        frame.contentWindow!.getComputedStyle(other.body).getPropertyValue('--tk-gap'),
      ];
      const counts = () => [document, root, other].map((one) => one.adoptedStyleSheets.length);
      const held = counts();
      shadow.destroy();
      framed.destroy();
      return { gaps, held, left: counts() };
    });
    expect(got).toEqual({ gaps: ['12px', '6px'], held: [0, 2, 2], left: [0, 0, 0] });
  });

  test('a link outside the document uses the sheets of the document', async () => {
    const got = await page.evaluate(() => {
      const link = document.createElement('a');
      const theme = K.applyTheme(link, { theme: K.masonry });
      const held = document.adoptedStyleSheets.length;
      theme.destroy();
      return [held, document.adoptedStyleSheets.length];
    });
    expect(got).toEqual([2, 0]);
  });

  test('a wrong theme throws and leaves the earlier one in place', async () => {
    const got = await page.evaluate(() => {
      const message = (run: () => unknown) => {
        try {
          run();
          return '';
        } catch (error) {
          return (error as Error).message;
        }
      };
      const node = document.getElementById('b')!;
      const wrong = { ...K.masonry, wall: { gap: Number.NaN } };
      const refused = message(() => K.applyTheme(node, { theme: wrong }));
      const none = [document.adoptedStyleSheets.length, node.hasAttribute('data-theme')];
      const theme = K.applyTheme(node, { theme: K.masonry });
      const text = message(() => theme.set({ theme: wrong, mode: 'dark' }));
      const state = [document.adoptedStyleSheets.length, node.dataset['theme'], node.dataset['mode']];
      theme.set({ mode: 'dark' });
      return {
        refused,
        none,
        text,
        state,
        mode: node.dataset['mode'],
        scope: K.compileTheme(K.masonry).scope,
        missing: message(() => K.applyTheme('#nope', { theme: K.masonry })),
        empty: message(() => K.applyTheme(null as never, { theme: K.masonry })),
      };
    });
    expect(got.refused).toBe('tiles-kit: theme "masonry", light, root: wall.gap needs a number, got NaN');
    expect(got.text).toBe(got.refused);
    expect(got.none).toEqual([0, false]);
    expect(got.state).toEqual([2, got.scope, 'light']);
    expect(got.mode).toBe('dark');
    expect(got.missing).toBe('tiles-kit: applyTheme() found no element for "#nope"');
    expect(got.empty).toBe('tiles-kit: applyTheme() needs an element, got null');
  });
});
