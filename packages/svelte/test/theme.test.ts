import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { compileTheme, masonry } from '@tiles-kit/themes';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { Theme } from '../src/index';
import { openScene, plain, render, renderScene, scenes } from './harness';

let script = '';
beforeAll(async () => {
  script = await scenes();
}, 60000);

test('the server writes the styles into the head and the marks on the element', () => {
  const markup = renderScene('themes');
  const [head, body] = [markup.head, plain(markup)];
  const { scope, styles } = compileTheme(masonry);
  for (const { css } of styles) expect(head).toContain(css);
  expect(body).not.toContain('<style');
  expect(body).toContain(`id="one" data-theme="${scope}" data-mode="light" data-page=""`);
  expect(body).toContain(`id="two" data-theme="${scope}" data-mode="dark"`);
});

test('the nonce is on the styles and not on the element', () => {
  const { head, body } = render(Theme, { theme: masonry, nonce: 'abc' });
  const tags = head.match(/<style[^>]*>/g)!;
  expect(tags.length).toBeGreaterThan(0);
  for (const tag of tags) expect(tag).toContain('nonce="abc"');
  expect(body).not.toContain('nonce');
});

describe.each(BROWSERS)('Theme in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test('themes side by side and nested, a changed theme under the same name', async () => {
    const { page, problems } = await openScene(browser, script, 'themes');
    await page.waitForSelector('[data-wall][data-ready]');
    const twice = async () => {
      const text = (await page.evaluate(`[
        ...[...document.querySelectorAll('style')].map((s) => s.textContent),
        ...document.adoptedStyleSheets.map((s) => [...s.cssRules].map((rule) => rule.cssText).join('\\n')),
      ].join('\\n')`)) as string;
      const own = text.match(/^\s*\[data-theme="[a-z]+-\w+"\]\s*\{/gm) ?? [];
      expect(own.length).toBeGreaterThan(1);
      return own.length - new Set(own).size;
    };
    const ink = (id: string) =>
      page.evaluate(`getComputedStyle(document.getElementById('${id}')).getPropertyValue('--tk-ground').trim()`);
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

    const dark = await ink('two');
    await page.evaluate(`set({ mode: 'light', late: true })`);
    expect(await ink('two')).not.toBe(dark);
    expect(await ink('five')).not.toBe(await ink('three'));
    expect(await twice()).toBe(0);
    await page.evaluate('unmount()');
    expect(await page.evaluate(`document.querySelectorAll('[data-theme]').length`)).toBe(0);
    expect(problems).toEqual([]);
    await page.close();
  });
});
