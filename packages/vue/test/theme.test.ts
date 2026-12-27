import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { compileTheme, masonry } from '@tiles-kit/themes';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { Theme } from '../src/index';
import { bundle, load, render } from './harness';
import { Scene } from './scenes';

let script = '';
beforeAll(async () => {
  script = await bundle('./scenes.client.ts');
}, 60000);

test('the server writes each style once, inside the first theme that needs it', async () => {
  const { body } = await render(Scene, { name: 'themes' });
  const { scope, styles } = compileTheme(masonry);
  expect(body.split(styles[0].css)).toHaveLength(2);
  expect(body.split(styles[1].css)).toHaveLength(2);
  expect(body.match(/<style/g)).toHaveLength(3);
  expect(body).toContain(`id="one" data-theme="${scope}" data-mode="light" data-page><style`);
  expect(body).toContain(`id="two" data-theme="${scope}" data-mode="dark"><!----></div>`);
  expect((await render(Scene, { name: 'themes' })).body).toBe(body);
});

test('the nonce is put on the styles only', async () => {
  const { body } = await render(Theme, { theme: masonry, nonce: 'abc' });
  const tags = body.match(/<style[^>]*>/g)!;
  expect(tags).toHaveLength(2);
  for (const tag of tags) expect(tag).toContain('nonce="abc"');
  expect(body).not.toMatch(/<div[^>]*nonce/);
});

describe.each(BROWSERS)('Theme in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test('two themes on a page, a changed theme under the same name', async () => {
    const { page, problems } = await load(browser, script, await render(Scene, { name: 'themes' }), {
      data: { story: 'themes' },
    });
    await page.waitForSelector('[data-wall][data-ready]');
    const ink = (id: string) =>
      page.evaluate(`getComputedStyle(document.getElementById('${id}')).getPropertyValue('--tk-ground')`);
    const gap = () => page.evaluate('info.gap');
    const held = () => page.evaluate('document.adoptedStyleSheets.length');
    expect(await page.locator('#app style').count()).toBe(0);
    expect(await page.locator('head style[data-tk-style]').count()).toBe(3);
    expect(await ink('one')).toBe(masonry.page.ground);
    expect(new Set([await ink('one'), await ink('two'), await ink('three')]).size).toBe(3);
    expect(await ink('four')).toBe(await ink('one'));
    expect(
      await page.evaluate(`getComputedStyle(document.getElementById('one')).minHeight === innerHeight + 'px'`),
    ).toBe(true);
    const before = await page.locator('#one').getAttribute('data-theme');
    const wide = await gap();
    expect(wide).toBe(masonry.wall?.gap);
    expect(await held()).toBe(3);
    await page.evaluate(`set({ first: 'spaced' })`);
    await expect.poll(gap).toBe(33);
    expect(await held()).toBe(4);
    expect(await page.locator('#one').getAttribute('data-theme')).toMatch(/^masonry-/);
    expect(await page.locator('#one').getAttribute('data-theme')).not.toBe(before);
    expect(await ink('one')).toBe(masonry.page.ground);
    await page.evaluate(`set({ first: 'masonry' })`);
    await expect.poll(gap).toBe(wide);
    await page.evaluate('set({ shown: false })');
    expect(await held()).toBe(2);
    await page.evaluate('unmount()');
    expect(await held()).toBe(0);
    expect(problems).toEqual([]);
    await page.close();
  });
});
