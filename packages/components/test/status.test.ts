import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

const COLORS =
  '<style>#root{--tk-done:rgb(1,1,1);--tk-ondone:rgb(2,2,2);--tk-warning:rgb(3,3,3);--tk-onwarning:rgb(4,4,4);--tk-error:rgb(5,5,5);--tk-onerror:rgb(6,6,6)}[data-tk]{transition:none!important}</style>';
const FILLS = { done: ['rgb(1, 1, 1)', 'rgb(2, 2, 2)'], error: ['rgb(5, 5, 5)', 'rgb(6, 6, 6)'] };

vi.setConfig({ testTimeout: 30000 });

const css = (page: Page, id: string, name: string, pseudo = '') =>
  page.evaluate(`getComputedStyle(document.getElementById('${id}'), '${pseudo}').${name}`) as Promise<string>;
const paint = async (page: Page, id: string) => [await css(page, id, 'backgroundColor'), await css(page, id, 'color')];

describe.each(BROWSERS)('status colors in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('a kind fills a solid badge and a solid button, the other looks keep their text color', async () => {
    const parts = (tk: string) =>
      ['', 'hot', 'soft', 'line', 'plain']
        .map(
          (look) =>
            `<span id="${tk}-${look}" data-tk="${tk}" data-kind="error" ${look && `data-look="${look}"`}>87</span>`,
        )
        .join('') +
      `<span id="${tk}-info" data-tk="${tk}" data-kind="info">1</span><span id="${tk}-none" data-tk="${tk}">1</span>`;
    const page = await open(browser, COLORS + parts('badge') + parts('button'));
    const ink = await css(page, 'root', 'color');
    for (const tk of ['badge', 'button']) {
      for (const look of ['', 'hot']) expect(await paint(page, `${tk}-${look}`)).toEqual(FILLS.error);
      for (const look of ['soft', 'line', 'plain']) expect(await css(page, `${tk}-${look}`, 'color')).toBe(ink);
      expect(await paint(page, `${tk}-info`)).toEqual(await paint(page, `${tk}-none`));
    }
    for (const look of ['soft', 'line'])
      expect(await css(page, `button-${look}`, 'boxShadow')).toContain(FILLS.error[0]);
    expect(await css(page, 'button-plain', 'backgroundColor', '::after')).toBe(FILLS.error[0]);
    await page.close();
  });

  test.concurrent('a pressed button is filled and differs from a resting one', async () => {
    const button = (id: string, attributes: string) =>
      `<button id="${id}" data-tk="button" data-kind="done" ${attributes}>Keep</button>`;
    const page = await open(
      browser,
      COLORS +
        ['', 'data-look="soft"', 'data-look="line"', 'data-look="plain"']
          .map((look, i) => button(`off${i}`, look) + button(`on${i}`, `${look} aria-pressed="true"`))
          .join(''),
    );
    for (const i of [0, 1, 2, 3]) {
      expect(await paint(page, `on${i}`)).toEqual(FILLS.done);
      const both = [`off${i}`, `on${i}`].map(async (id) => [await paint(page, id), await css(page, id, 'boxShadow')]);
      const [off, on] = await Promise.all(both);
      expect(on).not.toEqual(off);
      const boxes = await page.evaluate(`[off${i}, on${i}].map((el) => Math.round(el.getBoundingClientRect().width))`);
      expect(new Set(boxes as number[]).size).toBe(1);
    }
    await page.close();
  });

  test.concurrent('marks take the color of their own kind only', async () => {
    const page = await open(
      browser,
      `${COLORS}<div data-tk="notice" data-kind="error"><span id="own" data-part="mark"></span><span data-tk="dot" id="info" data-kind="info"></span><span data-tk="dot" id="done" data-kind="done"></span><button data-tk="button" id="retry">Retry</button><div data-tk="stat"><span data-part="delta" id="neutral" data-trend="up" data-kind="info">1</span></div></div>`,
    );
    expect(await css(page, 'own', 'backgroundColor', '::before')).toBe(FILLS.error[0]);
    expect(await css(page, 'own', 'backgroundColor', '::after')).toBe(FILLS.error[1]);
    expect(await css(page, 'done', 'backgroundColor', '::before')).toBe(FILLS.done[0]);
    expect(await css(page, 'info', 'content', '::before')).toBe('none');
    expect(await css(page, 'retry', 'backgroundColor')).toBe(await css(page, 'root', 'color'));
    expect(await css(page, 'neutral', 'backgroundColor', '::before')).toBe(await css(page, 'root', 'color'));
    await page.close();
  });

  test.concurrent('a trend sets the color of its arrow and a kind overrides it', async () => {
    const delta = (id: string, attributes: string) =>
      `<div data-tk="stat"><span data-part="delta" id="${id}" ${attributes}><span>12%</span></span></div>`;
    const page = await open(
      browser,
      COLORS +
        delta('up', 'data-trend="up"') +
        delta('down', 'data-trend="down"') +
        delta('bad', 'data-trend="up" data-kind="error"') +
        delta('good', 'data-trend="down" data-kind="done"') +
        delta('still', ''),
    );
    const fill = (id: string) => css(page, id, 'backgroundColor', '::before');
    expect(await Promise.all(['up', 'down', 'bad', 'good'].map(fill))).toEqual([
      FILLS.done[0],
      FILLS.error[0],
      FILLS.error[0],
      FILLS.done[0],
    ]);
    expect(await css(page, 'bad', 'backgroundImage', '::before')).toBe(
      (await css(page, 'up', 'backgroundImage', '::before')).replace(FILLS.done[1]!, FILLS.error[1]!),
    );
    expect(await css(page, 'still', 'content', '::before')).toBe('none');
    await page.close();
  });

  test.concurrent('a notification from code colors the shape and the sign apart', async () => {
    const page = await open(browser, COLORS);
    await page.evaluate(
      `n = UI.notifications({ root: '#root' }); n.show({ title: 'Lost', kind: 'error' }); n.show({ title: 'Note', kind: 'info' })`,
    );
    expect(
      await page.evaluate(
        `[...document.querySelectorAll('[data-part="icon"]')].map((svg) => [...svg.children].map((path) => { const s = getComputedStyle(path); return [s.fill, s.stroke]; }))`,
      ),
    ).toEqual([
      [
        [FILLS.error[0], expect.any(String)],
        ['none', FILLS.error[1]],
      ],
      [
        ['none', expect.any(String)],
        ['none', expect.any(String)],
      ],
    ]);
    await page.close();
  });

  test.concurrent('the filled part of a progress bar and of a ring takes the kind', async () => {
    const page = await open(
      browser,
      `${COLORS}<progress id="bar" data-tk="progress" data-kind="done" value=".5"></progress><div id="ring" data-tk="ring" data-kind="error"></div><div id="plain" data-tk="ring"></div>`,
    );
    const hot = (id: string) => page.evaluate(`getComputedStyle(${id}).getPropertyValue('--tk-hot').replace(/ /g, '')`);
    expect([await hot('bar'), await hot('ring')]).toEqual(['rgb(1,1,1)', 'rgb(5,5,5)']);
    expect(await hot('plain')).not.toBe('rgb(5,5,5)');
    await page.close();
  });

  test.concurrent('without a theme the colors have fallbacks', async () => {
    const page = await open(
      browser,
      '<span id="badge" data-tk="badge" data-kind="error">3</span><button id="button" data-tk="button" data-kind="done">Keep</button><span id="dot" data-tk="dot" data-kind="warning"></span>',
    );
    await page.evaluate(`root.removeAttribute('data-theme')`);
    await page.evaluate(`Promise.all(document.getAnimations().map((one) => one.finished))`);
    expect(await paint(page, 'badge')).toEqual(['rgb(174, 36, 27)', 'rgb(255, 255, 255)']);
    expect(await paint(page, 'button')).toEqual(['rgb(69, 176, 119)', 'rgb(16, 32, 26)']);
    expect(await css(page, 'dot', 'backgroundColor', '::before')).toBe('rgb(242, 182, 50)');
    await page.close();
  });

  test.skipIf(name === 'webkit')('forced colors drop the status colors and keep the marks', async () => {
    const page = await open(
      browser,
      `${COLORS}<span id="dot" data-tk="dot" data-kind="error"></span><button id="button" data-tk="button" data-kind="error">Delete</button><progress id="bar" data-tk="progress" data-kind="error" value=".5"></progress><div data-tk="stat"><span id="delta" data-part="delta" data-trend="down">1</span></div><div data-tk="menu"><button id="item" data-part="item" data-danger>Delete</button></div>`,
    );
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await css(page, 'dot', 'content', '::before')).toBe('none');
    expect(await css(page, 'dot', 'backgroundColor')).not.toBe(await css(page, 'button', 'backgroundColor'));
    const fills = [
      await css(page, 'button', 'backgroundColor'),
      await css(page, 'delta', 'backgroundColor', '::before'),
      await css(page, 'item', 'backgroundColor', '::before'),
    ];
    expect(fills).not.toContain(FILLS.error[0]);
    expect(await page.evaluate(`getComputedStyle(bar).getPropertyValue('--tk-hot').trim()`)).toBe('Highlight');
    await page.close();
  });
});
