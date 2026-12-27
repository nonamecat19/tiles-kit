import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { masonry } from '@tiles-kit/themes';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { bundle, load } from './harness';

let script = '';
beforeAll(async () => {
  script = await bundle('./wall.client.ts');
}, 60000);

describe.each(BROWSERS)('Theme in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test('two themes on a page, a changed theme under the same name', async () => {
    const { page, problems } = await load(browser, script, { story: 'themes' });
    await page.waitForSelector('[data-wall][data-ready]');
    const sheets = () =>
      page.evaluate(`[...document.querySelectorAll('style')].map((s) => s.textContent).filter((t) => t.includes('-'))`);
    const twice = async () => {
      const own = ((await sheets()) as string[]).flatMap((text) => text.match(/\[data-theme="[a-z]+-\w+"\]\{/g) ?? []);
      return own.length - new Set(own).size;
    };
    const ink = (id: string) =>
      page.evaluate(`getComputedStyle(document.getElementById('${id}')).getPropertyValue('--tk-ground')`);
    const gap = () => page.evaluate('info.gap');
    expect(await ink('one')).toBe(masonry.page.ground);
    expect(new Set([await ink('one'), await ink('two'), await ink('three')]).size).toBe(3);
    expect(await ink('four')).toBe(await ink('one'));
    expect(
      await page.evaluate(`getComputedStyle(document.getElementById('one')).minHeight === innerHeight + 'px'`),
    ).toBe(true);
    const before = await page.locator('#one').getAttribute('data-theme');
    const wide = await gap();
    expect(wide).toBe(masonry.wall?.gap);
    await page.evaluate(`set({ first: 'spaced' })`);
    await expect.poll(gap).toBe(33);
    expect(await page.locator('#one').getAttribute('data-theme')).toMatch(/^masonry-/);
    expect(await page.locator('#one').getAttribute('data-theme')).not.toBe(before);
    expect(await ink('one')).toBe(masonry.page.ground);
    await page.evaluate(`set({ first: 'masonry' })`);
    await expect.poll(gap).toBe(wide);
    expect(await twice()).toBe(0);
    const own = () => page.locator('style[data-tk-style]');
    expect(await own().count()).toBe(3);
    expect(await own().evaluateAll((all) => all.map((one) => (one as HTMLElement).nonce))).toEqual(['abc', 'abc', '']);
    expect(await page.locator('#two').getAttribute('data-mode')).toBe('dark');
    await page.evaluate('set({ more: false })');
    expect(await own().count()).toBe(2);
    await page.evaluate('unmount()');
    expect(await own().count()).toBe(0);
    expect(problems).toEqual([]);
    await page.close();
  });
});
