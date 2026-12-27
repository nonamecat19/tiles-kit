import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch, open, quiet, stopClock } from './browser.helpers';

const button = (n: number, tip = `Tip number ${n}`) =>
  `<button id="b${n}" data-tk="button" aria-describedby="t${n}">B${n}</button><span id="t${n}" data-tk="tooltip" popover="manual">${tip}</span>`;
const HTML = `<div style="padding:200px;display:flex;gap:10px">${button(1)}${button(2)}</div>`;
const start = (page: Page, options = '{delay:200}') =>
  page.evaluate(
    `window.before = document.getElementById('root').innerHTML; window.tips = [...document.querySelectorAll('[data-tk=tooltip]')].map((e) => UI.tooltip(e, ${options}))`,
  );
const shown = `[...document.querySelectorAll('[data-tk=tooltip]:popover-open')].map((e) => e.id).join()`;
const box = async (page: Page, id: string) => (await page.locator(id).boundingBox())!;

describe.each(BROWSERS)('tooltip in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('hover shows it after a delay, the next one at once, the pointer can rest on it', async () => {
    const page = await open(browser, HTML);
    const pass = await stopClock(page);
    await start(page);
    await page.locator('#b1').hover();
    await pass(190);
    expect(await page.evaluate(shown)).toBe('');
    await pass(20);
    expect(await page.evaluate(shown)).toBe('t1');
    const b = await box(page, '#b1');
    const t = await box(page, '#t1');
    expect(Math.abs(b.y - (t.y + t.height) - 8)).toBeLessThan(1.5);
    expect(Math.abs(b.x + b.width / 2 - t.x - t.width / 2)).toBeLessThan(1.5);
    await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2, { steps: 6 });
    await pass(500);
    expect(await page.evaluate(shown)).toBe('t1');
    await page.locator('#b2').hover();
    expect(await page.evaluate(shown)).toBe('t2');
    await page.mouse.move(5, 5);
    await pass(290);
    expect(await page.evaluate(shown)).toBe('t2');
    await pass(20);
    expect(await page.evaluate(shown)).toBe('');
    await page.close();
  });

  test.concurrent('focus shows it at once, Escape, a press and leaving hide it', async () => {
    const page = await open(browser, HTML);
    const pass = await stopClock(page);
    await start(page);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(shown)).toBe('t1');
    await page.keyboard.press('Escape');
    expect(await page.evaluate(`[${shown}, document.activeElement.id]`)).toEqual(['', 'b1']);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(shown)).toBe('t2');
    await page.keyboard.press('Enter');
    expect(await page.evaluate(shown)).toBe('');
    await page.locator('#b1').hover();
    await pass(210);
    expect(await page.evaluate(shown)).toBe('t1');
    await page.mouse.down();
    await page.mouse.up();
    await pass(350);
    expect(await page.evaluate(shown)).toBe('');
    await page.close();
  });

  test.concurrent('Escape hides the tooltip and leaves the dialog open', async () => {
    const page = await open(
      browser,
      `<dialog id="d" data-tk="dialog"><div data-part="panel">${button(1)}</div></dialog>`,
      { reducedMotion: 'reduce' },
    );
    await start(page);
    await page.evaluate(`UI.dialog(document.getElementById('d')).open()`);
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await page.locator('#b1').hover();
    await page.waitForFunction(`${shown} === 't1'`);
    await page.keyboard.press('Escape');
    expect(await page.evaluate(`[${shown}, document.getElementById('d').open]`)).toEqual(['', true]);
    await page.keyboard.press('Escape');
    await page.waitForFunction(`!document.getElementById('d').open`);
    await page.close();
  });

  test.concurrent.each([
    ['with anchors', ''],
    ['without anchors', '[data-tk=tooltip]{position-area:none!important}'],
  ])('it flips, stays on the screen and escapes a moved, clipped tile %s', async (_, css) => {
    const long = 'A long tip that has to wrap into several lines near the edge of the screen';
    const page = await open(
      browser,
      `<style>${css}.at{position:absolute}.tile{position:absolute;left:0;top:0;transform:translate(320px,300px);width:200px;height:120px;clip-path:inset(0);filter:drop-shadow(0 0 1px);container-type:size;will-change:transform}</style>
      <div class="at" style="left:0;top:0">${button(1, long)}</div><div class="at" style="right:0;top:400px">${button(2, long)}</div><div class="tile" data-tone="a">${button(3)}</div>`,
    );
    await start(page);
    for (const n of [1, 2, 3]) {
      await page.evaluate(`tips[${n - 1}].show()`);
      await quiet(page);
      const b = await box(page, `#b${n}`);
      const t = await box(page, `#t${n}`);
      expect(t.x).toBeGreaterThanOrEqual(7);
      expect(t.x + t.width).toBeLessThanOrEqual(893);
      const gap = n === 1 ? t.y - b.y - b.height : b.y - t.y - t.height;
      expect(Math.abs(gap - 8)).toBeLessThan(1.5);
      if (n === 3) expect(Math.abs(b.x + b.width / 2 - t.x - t.width / 2)).toBeLessThan(1.5);
      expect(await page.evaluate(`document.elementFromPoint(${t.x + t.width / 2}, ${t.y + t.height / 2}).id`)).toBe(
        `t${n}`,
      );
    }
    await page.close();
  });

  test.concurrent('it names an icon button, destroy restores the markup', async () => {
    const page = await open(
      browser,
      `<button id="b1" data-tk="button" data-icon>+</button><span id="t1" data-tk="tooltip">Add a tile</span>`,
    );
    await start(page, `{label:true,trigger:document.getElementById('b1')}`);
    expect(await page.getByRole('button', { name: 'Add a tile' }).count()).toBe(1);
    await page.evaluate(`tips[0].show(); tips[0].destroy()`);
    expect(await page.evaluate(`document.getElementById('root').innerHTML === before`)).toBe(true);
    await page.close();
  });

  test.concurrent('options change on a live element, the trigger does not', async () => {
    const page = await open(browser, `<button id="b1">+</button><button id="b2">-</button><span id="t1">Tip</span>`);
    await page.evaluate(`window.tip = UI.tooltip('#t1', { trigger: b1 })`);
    const refs = `[b1.getAttribute('aria-describedby'), b1.getAttribute('aria-labelledby')]`;
    expect(await page.evaluate(refs)).toEqual(['t1', null]);
    await page.evaluate(`tip.set({ label: true, delay: 0 })`);
    expect(await page.evaluate(refs)).toEqual([null, 't1']);
    await page.locator('#b1').hover();
    await page.waitForFunction(`tip.isOpen`);
    expect(
      await page.evaluate(
        `(() => { try { tip.set({ trigger: b2 }); } catch (e) { return [e.message, UI.tooltip(t1, { trigger: b1 }) === tip, tip.isOpen]; } })()`,
      ),
    ).toEqual([
      'tiles-kit: tooltip() on <span id="t1">: the trigger is fixed; destroy the tooltip and make a new one',
      true,
      true,
    ]);
    await page.evaluate(`tip.set({ label: undefined })`);
    expect(await page.evaluate(refs)).toEqual(['t1', null]);
    await page.close();
  });

  test.concurrent('touch does not show it', async () => {
    const page = await open(browser, HTML);
    const pass = await stopClock(page);
    await start(page);
    await page.evaluate(
      `document.getElementById('b1').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }))`,
    );
    await pass(300);
    expect(await page.evaluate(shown)).toBe('');
    await page.close();
  });
});
