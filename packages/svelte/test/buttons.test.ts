import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { openScene, scenes } from './harness';

let script = '';
beforeAll(async () => {
  script = await scenes();
}, 60000);

describe.each(BROWSERS)('button in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test('the attributes follow the props, and nothing is left after unmount', async () => {
    const { page, problems } = await openScene(browser, script, 'buttons');
    const count = page.getByRole('button', { name: /^Count/ });
    const send = page.getByRole('button', { name: 'Send' });
    const help = page.getByRole('link', { name: 'Help' });
    const read = (names: string[], of: typeof count) => Promise.all(names.map((one) => of.getAttribute(one)));
    expect(await read(['data-tk', 'type', 'data-look', 'data-tone', 'aria-pressed', 'aria-busy'], count)).toEqual([
      'button',
      'button',
      'hot',
      'b',
      'false',
      null,
    ]);
    expect(await read(['type', 'data-kind', 'data-tone', 'aria-pressed'], send)).toEqual([
      'submit',
      'error',
      null,
      null,
    ]);
    expect(await read(['type', 'data-tk', 'data-icon', 'href'], help)).toEqual([null, 'button', '', '#help']);
    await count.click();
    await expect.poll(() => count.textContent()).toBe('Count 1');
    await send.click();
    await expect.poll(() => send.getAttribute('aria-busy')).toBe('true');
    await page.evaluate('unmount()');
    await expect.poll(() => page.locator('[data-tk]').count()).toBe(0);
    expect(problems).toEqual([]);
    await page.close();
  });
});
