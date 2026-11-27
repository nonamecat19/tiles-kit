import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

const HTML = `<button id="go" data-tk="button" commandfor="d" command="show-modal">Open</button>
<dialog id="d" data-tk="dialog" data-tone="c"><form method="dialog" data-part="panel"><h2 data-part="title">Delete the wall?</h2><p data-part="text">Text</p>
<div data-part="actions"><button data-tk="button" data-look="line" value="no">Cancel</button><button data-tk="button" value="yes">Delete</button></div></form></dialog>`;
const start = (page: Page) => page.evaluate(`window.d = document.getElementById('d'); window.before = d.outerHTML; window.answers = []; d.addEventListener('close', () => answers.push(d.returnValue)); window.api = UI.dialog(d)`);
const still = (page: Page) => page.waitForFunction(`!d.hasAttribute('data-moving')`);

describe.each(BROWSERS)('dialog in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('grows out of the button, takes focus, gives it back with the answer', async () => {
    const page = await open(browser, HTML);
    await start(page);
    const button = (await page.locator('#go').boundingBox())!;
    const first = (await page.evaluate(`(() => { document.getElementById('go').click(); return new Promise((r) => { const look = () => d.open ? r((d.getAnimations()[0].pause(), d.getAnimations()[0].currentTime = 0, d.getBoundingClientRect().toJSON())) : requestAnimationFrame(look); look(); }); })()`)) as { x: number; width: number };
    expect(Math.abs(first.x - button.x)).toBeLessThan(1);
    expect(Math.abs(first.width - button.width)).toBeLessThan(1);
    await page.evaluate(`void d.getAnimations()[0].play()`);
    await still(page);
    const box = (await page.locator('#d').boundingBox())!;
    expect(box.width).toBe(480);
    expect(Math.abs(box.x + box.width / 2 - 450)).toBeLessThanOrEqual(8);
    expect(await page.evaluate(`[d.matches(':modal'), d.contains(document.activeElement), document.getElementById(d.getAttribute('aria-labelledby')).textContent]`)).toEqual([true, true, 'Delete the wall?']);
    await page.getByText('Delete', { exact: true }).click();
    await page.waitForFunction(`answers.length === 1`);
    expect(await page.evaluate(`[answers[0], document.activeElement.id, d.getAttribute('style')]`)).toEqual(['yes', 'go', null]);
    await page.close();
  });

  test.concurrent('Escape and a press outside close it, a press inside does not', async () => {
    const page = await open(browser, HTML);
    await start(page);
    for (const leave of [() => page.keyboard.press('Escape'), () => page.mouse.click(5, 780)]) {
      await page.evaluate(`api.open()`);
      await still(page);
      await page.locator('#d h2').click();
      expect(await page.evaluate('api.isOpen')).toBe(true);
      await leave();
      await page.waitForFunction('!d.open');
    }
    await page.close();
  });

  test.concurrent('Tab stays inside', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.evaluate(`api.open()`);
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(`document.activeElement === document.body || d.contains(document.activeElement)`)).toBe(true);
    }
    await page.close();
  });

  test.concurrent('reopening while it closes keeps it open', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.evaluate(`api.open(); api.close(); api.open()`);
    await still(page);
    expect(await page.evaluate(`[d.open, api.isOpen, d.hasAttribute('data-closing')]`)).toEqual([true, true, false]);
    await page.close();
  });

  test.concurrent('reduced motion opens and closes at once', async () => {
    const page = await open(browser, HTML, { reducedMotion: 'reduce' });
    await start(page);
    expect(await page.evaluate(`(() => { api.open(); const a = [d.open, d.getAnimations().length]; api.close('x'); return [...a, d.open, d.returnValue]; })()`)).toEqual([true, 0, false, 'x']);
    await page.close();
  });

  test.concurrent('long content scrolls inside a phone screen, destroy restores the markup', async () => {
    const page = await open(browser, HTML.replace('Text</p>', `${'Long text. '.repeat(400)}</p>`), { width: 390, reducedMotion: 'reduce' });
    await start(page);
    await page.evaluate(`api.open()`);
    const box = (await page.locator('#d').boundingBox())!;
    expect([box.x, box.y, box.width, box.height]).toEqual([16, 16, 358, 768]);
    expect(await page.evaluate(`(() => { const p = d.firstElementChild; return p.scrollHeight > p.clientHeight; })()`)).toBe(true);
    await page.evaluate(`api.destroy()`);
    expect(await page.evaluate(`d.outerHTML.replace(/ id="tk-dialog-\\d+"/, '') === before`)).toBe(true);
    await page.close();
  });
});
