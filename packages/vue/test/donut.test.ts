import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { DonutScene } from './donut.scene';
import { bundle, load, render } from './harness';

let script = '';
beforeAll(async () => {
  script = await bundle('./donut.client.ts');
}, 60000);

test('the server draws the chart, its names and its empty state', async () => {
  const { body } = await render(DonutScene);
  expect(body.match(/--tk-edge:polygon\(/g)).toHaveLength(3);
  expect(body).toContain('<span data-part="label">Rent</span> <span data-part="value">600 USD</span>');
  expect(body).toContain('<span data-part="share">60%</span>');
  expect(body).toContain('data-slot="2" data-tone="b"');
  expect(body).toContain('<div data-part="none">No spending</div>');
});

describe.each(BROWSERS)('Donut in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test('hydrates, selects, changes its options and leaves', async () => {
    const { page, problems, log } = await load(browser, script, await render(DonutScene));
    const chart = page.locator('#spending');
    await page.waitForSelector('#spending[data-live]');
    expect(await chart.locator('[data-part="plot"]').count()).toBe(1);
    expect(await chart.evaluate((el) => [el.className, el.dataset['scale'], el.dataset['look']])).toEqual([
      'mine',
      's',
      undefined,
    ]);
    expect(await chart.locator('[data-part="center"]').innerText()).toMatch(/^1,000\s+in May$/);

    await page.evaluate('set({ round: 1 })');
    await page.getByRole('button', { name: 'Food: 300 USD, 30%' }).click();
    expect(await log()).toEqual(['f1 round 1']);
    expect(await page.getByRole('button', { pressed: true }).getAttribute('aria-label')).toBe('Food: 300 USD, 30%');

    await page.evaluate('set({ pie: true, short: true })');
    expect(await chart.getAttribute('data-look')).toBe('pie');
    expect([
      await chart.locator('[data-part="arc"]').count(),
      await chart.locator('[data-part="center"]').count(),
    ]).toEqual([2, 0]);
    await page.evaluate('set({ pie: false, legend: false, pick: false })');
    expect(await chart.evaluate((el) => [el.dataset['look'], el.dataset['legend']])).toEqual([undefined, 'off']);
    expect(await chart.locator('[data-part="hit"]').count()).toBe(0);

    await page.evaluate('set({ shown: false })');
    expect(await chart.count()).toBe(0);
    expect(problems).toEqual([]);
    await page.close();
  });
});
