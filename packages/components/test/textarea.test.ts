import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

const HTML = `<form id="f"><div data-tk="field" id="note"><label for="area">Note</label><textarea id="area" data-tk="input" data-rows="2" name="note">Hi</textarea><p data-part="hint">Shown under the plan</p><p data-part="count"></p></div><button>Send</button></form>`;
const start = (page: Page, options = '{ max: 10 }') =>
  page.evaluate(
    `window.old = document.getElementById('note').innerHTML; window.area = document.querySelector('textarea'); window.t = UI.textarea(area, ${options}); UI.textarea(area) === t`,
  );
const count = (page: Page) => page.evaluate(`document.querySelector('[data-part=count]').textContent`);
const say = (page: Page) => page.evaluate(`document.querySelector('[role=status]').textContent`);
const height = (page: Page) => page.evaluate(`document.querySelector('textarea').offsetHeight`) as Promise<number>;

describe.each(BROWSERS)('textarea in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('counts at once and announces after a pause', async () => {
    const page = await open(browser, HTML);
    expect(await start(page)).toBe(true);
    expect(await count(page)).toBe('8 characters left');
    await page.getByLabel('Note').press('End');
    await page.keyboard.type(' there');
    expect(await count(page)).toBe('2 characters left');
    expect(await say(page)).toBe('');
    await page.waitForFunction(`document.querySelector('[role=status]').textContent === '2 characters left'`);
    await page.keyboard.type('xxx');
    expect(await count(page)).toBe('1 character too many');
    expect(await page.evaluate(`[area.validity.valid, area.validationMessage]`)).toEqual([
      false,
      '1 character too many',
    ]);
    await page.keyboard.press('Backspace');
    expect(await page.evaluate(`area.validity.valid`)).toBe(true);
    await page.evaluate(`document.getElementById('f').reset()`);
    await page.waitForFunction(`document.querySelector('[data-part=count]').textContent === '8 characters left'`);
    await page.evaluate(`t.destroy()`);
    expect(await page.evaluate(`document.getElementById('note').innerHTML === old`)).toBe(true);
    await page.close();
  });

  test.concurrent('works together with field()', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(`UI.field(document.getElementById('note'))`);
    await start(page);
    await page.getByLabel('Note').fill('Far too long');
    await page.keyboard.press('Tab');
    const error = page.locator('[data-part=error]');
    expect(await error.textContent()).toBe('2 characters too many');
    expect(await error.isVisible()).toBe(true);
    await page.getByLabel('Note').fill('Short');
    expect(await error.isVisible()).toBe(false);
    await page.close();
  });

  test.concurrent('a server error and the limit do not clear each other or a reason set by the page', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(`window.f = UI.field('#note')`);
    await start(page);
    const look = () => page.evaluate(`[area.validity.valid, area.validationMessage]`);
    await page.evaluate(`f.setError('Already used')`);
    expect(await look()).toEqual([false, 'Already used']);
    await page.getByLabel('Note').fill('Far too long');
    expect(await look()).toEqual([false, '2 characters too many']);
    await page.evaluate(`f.setError('Already used')`);
    expect(await look()).toEqual([false, 'Already used']);
    await page.evaluate(`f.setError(null)`);
    expect(await look()).toEqual([false, '2 characters too many']);
    await page.getByLabel('Note').fill('Short');
    expect(await look()).toEqual([true, '']);
    await page.evaluate(`area.setCustomValidity('Mine')`);
    await page.getByLabel('Note').fill('Other');
    expect(await look()).toEqual([false, 'Mine']);
    await page.close();
  });

  test.concurrent('options change and refresh reads the text again', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.evaluate(`t.set({ max: 1 })`);
    expect(await count(page)).toBe('1 character too many');
    await page.evaluate(`t.set({ text: (used, max) => used + '/' + max })`);
    expect(await count(page)).toBe('2/1');
    await page.evaluate(`t.set({ max: undefined, text: undefined })`);
    expect(await count(page)).toBe('2 characters');
    expect(await page.evaluate(`area.validity.valid`)).toBe(true);
    await page.evaluate(`area.value = 'Hello'; t.refresh() === t`);
    expect(await count(page)).toBe('5 characters');
    await page.close();
  });

  test.concurrent('grows with the text up to the limit and shrinks back', async () => {
    const page = await open(browser, HTML);
    await start(page, '{}');
    const small = await height(page);
    await page.getByLabel('Note').fill('a\nb\nc\nd\ne');
    const grown = await height(page);
    expect(grown).toBeGreaterThan(small + 40);
    await page.getByLabel('Note').fill('a\n'.repeat(60));
    const full = await height(page);
    expect(full).toBeGreaterThan(grown);
    expect(full).toBeLessThan(400);
    await page.getByLabel('Note').fill('a');
    expect(await height(page)).toBe(small);
    await page.close();
  });

  test.concurrent('read-only text has the color of the page, not of the dark field', async () => {
    const page = await open(browser, `<textarea data-tk="input" aria-label="a" readonly>Hi</textarea>`, {
      theme: 'device',
    });
    expect(
      await page.evaluate(
        `getComputedStyle(document.querySelector('textarea')).color === getComputedStyle(document.getElementById('root')).color`,
      ),
    ).toBe(true);
    await page.close();
  });

  test.concurrent('one row is as high as an input', async () => {
    const page = await open(
      browser,
      `<input data-tk="input" aria-label="a"><textarea data-tk="input" data-rows="1" aria-label="b"></textarea>`,
    );
    expect(
      await page.evaluate(
        `Math.abs(document.querySelector('input').offsetHeight - document.querySelector('textarea').offsetHeight)`,
      ),
    ).toBeLessThanOrEqual(1);
    await page.close();
  });
});
