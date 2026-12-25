import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { frames, openScene, scenes } from './harness';

let script = '';
beforeAll(async () => {
  script = await scenes();
}, 60000);

const dom = (page: Page) =>
  page.evaluate(`[...document.querySelectorAll('[data-wall]>[data-tile]')].map((e) => e.dataset.tile).join()`);
const planned = (page: Page) => page.evaluate(`Object.keys(info.items).sort().join()`);

describe.each(BROWSERS)('tiles in blocks in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test('tiles of a wall that moved them come, go and change places', async () => {
    const { page, problems, log } = await openScene(browser, script, 'wrapped');
    await page.waitForSelector('[data-wall][data-ready]');
    const clock = page.locator('[data-tile="a"]');
    await clock.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect.poll(log).toEqual(['order b,a,c', 'order b,c,a']);
    await expect.poll(() => dom(page)).toBe('b,c,a');
    expect(await page.evaluate('document.activeElement.dataset.tile')).toBe('a');

    await page.evaluate(`set({ ids: ['a', 'c'] })`);
    await expect.poll(() => planned(page)).toBe('a,c');
    expect(await dom(page)).toBe('c,a');
    await page.evaluate(`set({ ids: ['a', 'c', 'hidden', 'd', 'e'] })`);
    await expect.poll(() => planned(page)).toBe('a,c,d,e');
    expect(await page.locator('[data-tile="d"]').textContent()).toBe('d');
    await page.evaluate(`set({ ids: ['e', 'd', 'c'] })`);
    await expect.poll(() => planned(page)).toBe('c,d,e');
    expect(await page.locator('[data-wall]>[data-tile]').count()).toBe(3);
    await page.evaluate(`set({ ids: [] })`);
    expect(await page.locator('[data-tile]').count()).toBe(0);
    await page.evaluate(`set({ ids: ['z'] })`);
    await expect.poll(() => planned(page)).toBe('z');

    await page.evaluate('set({ shown: false })');
    expect(await page.locator('[data-wall],[data-tile],[aria-live]').count()).toBe(0);
    await page.evaluate('set({ shown: true })');
    await page.waitForSelector('[data-wall][data-ready]');
    expect(await dom(page)).toBe('z');
    await page.evaluate('unmount()');
    expect(await page.evaluate(`document.getElementById('app').innerHTML`)).toBe('');
    expect(problems).toEqual([]);
    await page.close();
  });

  test.each([['c', 'a'], ['c'], ['a', 'b']])('tiles of a moved wall stay when the others go: %s %s', async (...ids) => {
    const { page, problems } = await openScene(browser, script, 'wrapped');
    await page.waitForSelector('[data-wall][data-ready]');
    await page.evaluate(`set({ ids: ['a', 'b', 'c', 'd'] })`);
    await page.locator('[data-tile="a"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => dom(page)).toBe('b,a,c,d');
    const left = ids.filter(Boolean);
    await page.evaluate(`set({ ids: ${JSON.stringify(left)} })`);
    await expect
      .poll(async () =>
        String(await dom(page))
          .split(',')
          .sort(),
      )
      .toEqual(left.sort());
    await expect.poll(() => planned(page)).toBe(left.join());
    expect(problems).toEqual([]);
    await page.close();
  });

  test('tiles that the app puts in the reported order keep the focus', async () => {
    const { page, problems } = await openScene(browser, script, 'wrapped');
    await page.waitForSelector('[data-wall][data-ready]');
    await page.evaluate('set({ follows: true })');
    for (const id of ['a', 'b', 'c']) {
      await page.locator(`[data-tile="${id}"]`).focus();
      for (const key of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowRight']) {
        await page.keyboard.press(key);
        await frames(page);
        expect([key, await page.evaluate('document.activeElement.dataset.tile')]).toEqual([key, id]);
      }
    }
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a changed style leaves what the wall wrote', async () => {
    const { page, problems } = await openScene(browser, script, 'board');
    await page.waitForSelector('[data-wall][data-ready]');
    const geometry = () =>
      page.evaluate(`[...document.querySelectorAll('[data-wall],[data-tile]')].map((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return [el.style.length, x, y, width, height].join();
      })`);
    const color = () =>
      page.evaluate(`[...document.querySelectorAll('[data-wall],[data-tile]')].map((el) => el.style.color).join()`);
    const before = await geometry();
    expect(await color()).toBe('red,red,red,red,red');
    await page.evaluate(`set({ color: 'blue' })`);
    expect(await color()).toBe('blue,blue,blue,blue,blue');
    expect(await geometry()).toEqual(before);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('changes in place reach the wall and the widgets', async () => {
    const board = await openScene(browser, script, 'board');
    await board.page.waitForSelector('[data-wall][data-ready]');
    await board.page.evaluate(`change((board) => { board.order.reverse(); board.tiles.clock.w = 3; })`);
    await expect.poll(() => dom(board.page)).toBe('notes,map,mail,clock');
    await expect.poll(() => board.page.evaluate('info.items.clock.w')).toBe(3);
    expect(board.problems).toEqual([]);
    await board.page.close();

    const { page, problems } = await openScene(browser, script, 'parts');
    await page.waitForSelector('[data-tk="bars"][data-live]');
    await page.evaluate(`parts.data.push({ label: 'Wed', value: 3, day: 'we' })`);
    await expect.poll(() => page.locator('[data-tk="bars"] [data-part="bar"]').count()).toBe(3);
    expect(problems).toEqual([]);
    await page.close();
  });
});
