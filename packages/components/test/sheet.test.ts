import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

vi.setConfig({ testTimeout: 20000 });
const HTML = `<button id="t">Open</button><dialog id="d" data-tk="dialog" data-tone="c"><form method="dialog" data-part="panel"><h2 data-part="title">Delete the wall?</h2><p data-part="text">It cannot be undone.</p><div data-part="actions"><button id="no">Cancel</button><button id="yes" value="yes">Delete</button></div></form></dialog>`;

describe.each(BROWSERS)('sheet, locked dialog and disclosure in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent.each([
    ['ltr', 'reduce'],
    ['rtl', 'reduce'],
    ['ltr', 'no-preference'],
    ['rtl', 'no-preference'],
  ] as const)('a sheet stands at its edge, %s, motion: %s', async (dir, reducedMotion) => {
    const page = await open(browser, HTML.replace('<dialog ', `<dialog dir="${dir}" `), { reducedMotion });
    await page.evaluate(`window.d = UI.dialog('#d')`);
    for (const side of ['start', 'end', 'bottom']) {
      await page.evaluate(`d.element.dataset.side = '${side}'; d.open(document.getElementById('t'))`);
      await page.waitForFunction(`d.isOpen && !d.element.hasAttribute('data-moving')`);
      const b = (await page.locator('#d').boundingBox())!;
      const left = (side === 'start') === (dir === 'ltr');
      if (side === 'bottom')
        expect([Math.round(b.x), Math.round(b.width), Math.round(b.y + b.height)]).toEqual([130, 640, 792]);
      else expect([Math.round(b.x), b.y, b.width, b.height]).toEqual([left ? 8 : 472, 8, 420, 784]);
      const yes = (await page.locator('#yes').boundingBox())!;
      expect(b.y + b.height - yes.y - yes.height).toBeLessThan(40);
      await page.keyboard.press('Escape');
      await page.waitForFunction(`!d.element.open`);
    }
    await page.close();
  });

  test.concurrent('a locked dialog stays when its focused button gets disabled', async () => {
    const page = await open(browser, HTML, { reducedMotion: 'reduce' });
    await page.evaluate(`window.d = UI.dialog('#d', { locked: true }); d.open()`);
    await page.locator('#yes').focus();
    await page.evaluate(`document.getElementById('yes').disabled = true`);
    await page.waitForFunction('document.activeElement === document.body');
    for (let i = 0; i < 4; i++) await page.keyboard.press('Escape');
    expect(await page.evaluate('d.isOpen')).toBe(true);
    await page.evaluate(`d.set({ locked: false })`);
    await page.keyboard.press('Escape');
    await page.waitForFunction('!d.isOpen');
    await page.close();
  });

  test.concurrent('components inside a dialog or a popover keep their own parts', async () => {
    const header = `<div id="h" data-tk="header"><div data-part="text"><h3 data-part="title">Kitchen</h3></div><div data-part="actions"><button data-tk="button">Edit</button></div></div>`;
    const looks = `['text', 'title', 'actions'].map((part) => { const c = getComputedStyle(document.querySelector('#h [data-part=' + part + ']')); return [c.color === getComputedStyle(document.getElementById('h')).color, c.letterSpacing, c.justifyContent, c.marginTop].join(' '); })`;
    const plain = await open(browser, header);
    const wanted = await plain.evaluate(looks);
    await plain.close();
    for (const box of [
      `<dialog id="d" data-tk="dialog" data-tone="c"><div data-part="panel">${header}</div></dialog>`,
      `<div popover id="d" data-tk="popover" data-tone="c"><div data-part="panel">${header}</div></div>`,
    ]) {
      const page = await open(browser, box);
      await page.evaluate(`(d.showModal ?? d.showPopover).call(d)`);
      expect(await page.evaluate(looks)).toEqual(wanted);
      await page.close();
    }
  });

  test.concurrent('a locked dialog closes only from code', async () => {
    const page = await open(browser, HTML, { reducedMotion: 'reduce' });
    await page.evaluate(
      `window.d = UI.dialog('#d', { locked: true }); void d.ask().then((answer) => { window.answer = answer; })`,
    );
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.mouse.click(5, 5);
    await page.locator('#yes').click();
    expect(await page.evaluate('d.isOpen')).toBe(true);
    await page.evaluate(`d.set({ locked: false })`);
    await page.locator('#yes').click();
    await page.waitForFunction(`window.answer === 'yes' && !d.isOpen`);
    await page.close();
  });

  test.concurrent('disclosures open with the keyboard, a shared name keeps one open', async () => {
    const one = (id: string) =>
      `<details id="${id}" data-tk="disclosure" name="faq"><summary><span data-part="title">${id}</span></summary><div data-part="body">Text</div></details>`;
    const page = await open(browser, one('a') + one('b'));
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    expect(await page.evaluate('[a.open, b.open]')).toEqual([true, false]);
    await page.getByText('Text').first().waitFor();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    expect(await page.evaluate('[a.open, b.open]')).toEqual([false, true]);
    await page.close();
  });
});
