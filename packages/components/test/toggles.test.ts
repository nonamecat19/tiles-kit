import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

const HTML = `<form id="f">
  <fieldset data-tk="choices"><legend>Rooms</legend>
    <label data-tk="choice"><input type="checkbox" data-tk="checkbox" name="room" value="kitchen" checked><span>Kitchen</span><span data-part="hint">Two walls</span></label>
    <label data-tk="choice"><input type="checkbox" data-tk="checkbox" name="room" value="bath"><span>Bath</span></label>
  </fieldset>
  <fieldset data-tk="choices"><legend>Seam</legend>
    <label data-tk="choice"><input type="radio" data-tk="radio" name="seam" value="thin" required><span>Thin</span></label>
    <label data-tk="choice"><input type="radio" data-tk="radio" name="seam" value="wide" required><span>Wide</span></label>
    <p data-part="error">Pick a seam</p>
  </fieldset>
  <label data-tk="choice"><span>Snap</span><input type="checkbox" role="switch" data-tk="switch" name="snap"></label>
  <label data-tk="choice"><input type="checkbox" role="switch" data-tk="switch" name="lock" disabled><span>Lock</span></label>
  <input type="checkbox" data-tk="checkbox" data-scale="s" aria-label="Small">
  <button>Send</button></form>`;
const data = (page: Page) =>
  page.evaluate(`[...new FormData(document.getElementById('f'))].map((x) => x.join('=')).join('&')`);
const look = (page: Page, selector: string, part: string, property: string) =>
  page.evaluate(
    `getComputedStyle(document.querySelector(${JSON.stringify(selector)}), ${JSON.stringify(part)}).getPropertyValue(${JSON.stringify(property)})`,
  );

describe.each(BROWSERS)('checkbox, radio and switch in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('labels and keys change the value, the form sends and resets it', async () => {
    const page = await open(browser, HTML);
    await page.getByText('Bath').click();
    await page.getByRole('switch', { name: 'Snap' }).focus();
    await page.keyboard.press('Space');
    await page.getByRole('radio', { name: 'Thin' }).focus();
    await page.keyboard.press('ArrowDown');
    expect(await data(page)).toBe('room=kitchen&room=bath&seam=wide&snap=on');
    await page.getByText('Lock').click({ force: true });
    expect(await page.getByRole('switch', { name: 'Lock' }).isChecked()).toBe(false);
    await page.evaluate(`document.getElementById('f').reset()`);
    expect(await data(page)).toBe('room=kitchen');
    await page.close();
  });

  test.concurrent('the marks follow the state', async () => {
    const page = await open(browser, HTML, { reducedMotion: 'reduce' });
    const box = '[value=bath]';
    expect(await look(page, box, '::before', 'scale')).toBe('0');
    await page.evaluate(`document.querySelector('${box}').indeterminate = true`);
    expect(await look(page, box, '::before', 'scale')).toBe('1');
    const bar = await look(page, box, '::before', 'clip-path');
    await page.getByText('Bath').click();
    expect(await look(page, box, '::before', 'scale')).toBe('1');
    expect(await look(page, box, '::before', 'clip-path')).not.toBe(bar);
    const before = await look(page, '[name=snap]', '::after', 'translate');
    await page.getByText('Snap').click();
    expect(await look(page, '[name=snap]', '::after', 'translate')).not.toBe(before);
    await page.evaluate(`document.getElementById('root').dir = 'rtl'`);
    expect(parseFloat((await look(page, '[name=snap]', '::after', 'translate')) as string)).toBeLessThan(0);
    await page.close();
  });

  test.concurrent('an unanswered required group shows its error only after sending', async () => {
    const page = await open(browser, HTML);
    const error = page.getByText('Pick a seam');
    expect(await error.isVisible()).toBe(false);
    await page.getByText('Send').click();
    expect(await error.isVisible()).toBe(true);
    await page.getByText('Wide').click();
    expect(await error.isVisible()).toBe(false);
    await page.close();
  });

  test.concurrent('rows are 44 px high and even a small box takes a click in 24 px', async () => {
    const page = await open(browser, HTML);
    const row = (await page.locator('[data-tk=choice]', { hasText: 'Bath' }).boundingBox())!;
    expect(row.height).toBeGreaterThanOrEqual(44);
    const small = page.getByLabel('Small');
    const box = (await small.boundingBox())!;
    expect(Math.round(box.width)).toBe(20);
    await page.mouse.click(box.x - 1, box.y + box.height / 2);
    expect(await small.isChecked()).toBe(true);
    await page.close();
  });
});
