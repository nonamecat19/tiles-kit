import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { presets } from '@tiles-kit/themes';
import type { ThemeName } from '@tiles-kit/themes';
import { toRgba } from '../../src/components/theme/color';
import { themeValues } from '../../src/components/theme/skin';
import { BROWSERS, PRESETS, lowContrast, settle, useStage } from './harness';

const STATES = ['done', 'warning', 'error'] as const;
const EDGED = `[...document.querySelectorAll('[data-testid]')].filter((e) => !/-(score|plain|dot|small)-|notice-info/.test(e.dataset.testid))`;
const MARKS = `[...document.querySelectorAll('[aria-hidden] > svg[viewBox="0 0 24 24"], [role=img] > svg, [data-testid*="-plain-"] [aria-hidden]:not(svg)')]`;

const light = (color: string) =>
  toRgba(color)
    .slice(0, 3)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
const contrast = (one: string, other: string) => {
  const [a, b] = [light(one), light(other)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};
const shot = async (page: Page) => (await page.screenshot({ fullPage: true })).toString('base64');

async function lostEdges(page: Page, list: string, least = 3): Promise<[string, number][]> {
  const spots = await page.evaluate(`${list}.map((e) => {
    const b = e.getBoundingClientRect();
    return { name: e.dataset.testid ?? e.parentElement.getAttribute('aria-label') ?? 'mark', x: b.left + b.width / 2, y: b.bottom + scrollY };
  })`);
  expect((spots as unknown[]).length).toBeGreaterThan(0);
  const front = await shot(page);
  await page.evaluate(
    `${list}.forEach((e) => { e.style.visibility = 'hidden'; e.querySelectorAll('*').forEach((one) => { one.style.visibility = 'hidden'; }); })`,
  );
  const back = await shot(page);
  return page.evaluate(`(async () => {
    const scale = devicePixelRatio;
    const read = async (data) => {
      const image = new Image(); image.src = 'data:image/png;base64,' + data; await image.decode();
      const c = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }).getContext('2d', { willReadFrequently: true });
      c.drawImage(image, 0, 0); return c;
    };
    const [front, back] = [await read('${front}'), await read('${back}')];
    const lum = (p) => p.map((v) => v / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
    return ${JSON.stringify(spots)}.map(({ name, x, y }) => {
      let best = 1;
      for (let up = 0; up < 4 * scale; up++) {
        const at = [Math.round(x * scale), Math.round(y * scale) - up, 1, 1];
        const [a, b] = [front, back].map((c) => lum([...c.getImageData(...at).data].slice(0, 3)));
        best = Math.max(best, (Math.max(a, b) + .05) / (Math.min(a, b) + .05));
      }
      return [name, +best.toFixed(2)];
    }).filter(([, v]) => v < ${least});
  })()`) as Promise<[string, number][]>;
}

test('the text of a status color is readable on its fill in every theme, mode and tone', () => {
  const low: unknown[] = [];
  for (const [name, mode] of PRESETS) {
    const { plain, tones } = themeValues(presets[name as ThemeName], mode);
    for (const [tone, skin] of Object.entries({ plain, ...tones }))
      for (const kind of STATES) {
        const { fill, on } = skin.status[kind];
        expect(toRgba(fill)[3]).toBe(1);
        const value = contrast(fill, on);
        if (value < 4.5) low.push([name, mode, tone, kind, value]);
      }
  }
  expect(low).toEqual([]);
});

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, './status.scene.tsx');
  const { status } = themeValues(presets.masonry, 'light').plain;
  const fills = (page: Page, id: string) =>
    page.getByTestId(id).evaluate((el) =>
      [el, ...el.querySelectorAll('*')].flatMap((one) => {
        const { backgroundColor, borderTopColor, borderTopWidth } = getComputedStyle(one);
        const line = borderTopWidth === '0px' ? '' : borderTopColor;
        return [backgroundColor, line, one.getAttribute('fill') ?? ''].map((color) =>
          color.replace(/^rgb\((.*)\)$/, 'rgba($1, 1)'),
        );
      }),
    );
  const css = (color: string) => color.replace(/^rgba(.*), 1\)$/, 'rgb$1)');
  const inkOf = (page: Page, text: string, id: string) =>
    page
      .getByTestId(id)
      .getByText(text, { exact: true })
      .evaluate((el) => getComputedStyle(el).color);

  test('a kind fills a solid badge and button, and colors the mark or the edge of the others', async () => {
    const { page } = await stage.open('gallery', { width: 1800 });
    const ink = css(themeValues(presets.masonry, 'light').page.ink);
    for (const kind of STATES) {
      const { fill } = status[kind];
      const on = css(status[kind].on);
      for (const id of [`page-badge-${kind}`, `page-score-${kind}`, `page-solid-${kind}`])
        expect(await fills(page, id), id).toContain(fill);
      expect(await inkOf(page, '87', `page-score-${kind}`)).toBe(on);
      expect(await page.getByTestId(`page-score-${kind}`).locator('svg[viewBox="0 0 24 24"]').count()).toBe(0);
      expect(await inkOf(page, kind, `page-solid-${kind}`)).toBe(on);
      for (const look of ['soft', 'line']) expect(await fills(page, `page-${look}-${kind}`), look).toContain(fill);
      expect(await fills(page, `page-plain-${kind}`)).toContain(fill);
      expect(await fills(page, `page-dot-${kind}`)).toContain(fill);
      expect(await fills(page, `page-notice-${kind}`)).toContain(fill);
      for (const look of ['soft', 'line', 'plain']) expect(await inkOf(page, kind, `page-${look}-${kind}`)).toBe(ink);
    }
    expect(await fills(page, 'page-badge-info')).toContain(themeValues(presets.masonry, 'light').page.ink);
    await page.close();
  });

  test('a kind wins over the hot look and a tone, and a pressed button is solid', async () => {
    const { page } = await stage.open('rules');
    for (const id of ['hot-badge', 'hot-button', 'chosen'])
      expect(await fills(page, id), id).toContain(status.error.fill);
    expect(await page.getByTestId('chosen').getAttribute('aria-pressed')).toBe('true');
    expect(await fills(page, 'icon')).toContain(status.error.fill);
    expect(await fills(page, 'plain')).toContain(themeValues(presets.masonry, 'light').tones.b.status.done.fill);
    await page.close();
  });

  test('hover and press keep the text of a filled button readable', async () => {
    const { page } = await stage.open('rules');
    const button = page.getByTestId('hot-button');
    await button.hover();
    await page.mouse.down();
    await settle(page);
    const layer = await button.evaluate((el) => {
      const { backgroundColor, opacity } = getComputedStyle(el.lastElementChild!);
      return [backgroundColor, opacity];
    });
    expect(layer).toEqual(['rgb(0, 0, 0)', '0.14']);
    await page.mouse.up();
    await page.close();
  });

  test('a trend has a color, and a kind changes it', async () => {
    const { page } = await stage.open('gallery', { width: 1800 });
    const arrows = await page
      .getByRole('img', { name: /^(Up|Down)$/ })
      .evaluateAll((all) =>
        all.slice(0, 4).map((el) => [...el.querySelectorAll('path')].map((one) => one.getAttribute('fill')).slice(1)),
      );
    const { ink } = themeValues(presets.masonry, 'light').page;
    const { done, error } = status;
    expect(arrows).toEqual([
      [done.fill, done.on],
      [error.fill, error.on],
      [error.fill, error.on],
      ['#000', ink],
    ]);
    await page.close();
  });

  test('colors add nothing to the names', async () => {
    const { page } = await stage.open('gallery', { width: 1800 });
    expect(await page.getByRole('button', { name: 'error', exact: true }).count()).toBe(20);
    expect(await page.getByRole('img', { name: 'a warning', exact: true }).count()).toBe(1);
    expect(await page.getByTestId('page-notice-error').getAttribute('role')).toBe('alert');
    expect(await page.getByTestId('page-notice-error').getByRole('img', { name: 'Error' }).count()).toBe(1);
    expect(await page.getByRole('progressbar', { name: 'page done' }).getAttribute('aria-valuenow')).toBe('60');
    await page.close();
  });

  test('a dangerous answer and a dangerous menu item keep their sign', async () => {
    const { page } = await stage.open('overlays', { width: 760 });
    await page.getByRole('button', { name: 'More' }).click();
    await settle(page);
    const item = page.getByRole('menuitem', { name: 'Delete' });
    expect(await item.locator('svg[viewBox="0 0 24 24"]').count()).toBe(1);
    const { error } = themeValues(presets.masonry, 'light').tones.c.status;
    expect(await fills(page, 'delete')).toContain(error.fill);
    await item.click();
    await page.getByRole('button', { name: 'Ask' }).click();
    const answer = page.getByRole('alertdialog').getByRole('button', { name: 'Delete' });
    expect(await answer.locator('svg[viewBox="0 0 24 24"]').count()).toBe(1);
    expect(await answer.evaluate((el) => el.outerHTML)).toMatch(new RegExp(css(error.fill).replace(/^rgb\(|\)$/g, '')));
    await page.close();
  });

  test.runIf(name === 'chromium')('forced colors keep the marks and the strong edges', async () => {
    const { page } = await stage.open('gallery', { width: 1800, context: { forcedColors: 'active' } });
    const edge = (id: string) =>
      page
        .getByTestId(id)
        .evaluate((el) => Math.max(...[...el.children].map((one) => parseFloat(getComputedStyle(one).borderTopWidth))));
    expect(await edge('page-notice-error')).toBe(3);
    expect(await edge('page-notice-done')).toBe(1);
    expect(await edge('page-solid-error')).toBe(1);
    expect(await edge('page-pressed-error')).toBe(3);
    expect(await fills(page, 'page-dot-error')).not.toContain(status.error.fill);
    expect(await page.getByTestId('page-dot-error').locator('mask').count()).toBe(1);
    await page.close();
  });

  describe.runIf(name === 'chromium')('in every theme', () => {
    test.concurrent.each(PRESETS)(
      'status colors are readable and have an edge on every surface: %s %s',
      async (theme, mode) => {
        const options = { theme, mode, width: 1800, height: 1500 };
        const { page } = await stage.open('gallery', { ...options, context: { deviceScaleFactor: 2 } });
        for (const list of [MARKS, EDGED]) expect(await lostEdges(page, list)).toEqual([]);
        await page.close();
        const text = await stage.open('gallery', options);
        expect(await lowContrast(text.page)).toEqual([]);
        await text.page.close();
      },
      60000,
    );
  });
});
