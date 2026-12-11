import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

const many = Array.from({ length: 60 }, (_, i) => `<option>Room number ${i + 1}</option>`).join('');
const field = (options: string, extra = '') =>
  `<form id="f"><div data-tk="field"><label for="r">Room</label><select id="r" name="room" data-tk="select" ${extra}>${options}</select></div></form>`;
const FEW = '<option value="">Choose a room</option><option value="k">Kitchen</option><option value="h">Hall</option>';

describe.each(BROWSERS)('select in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('keeps the native keyboard, form value and sizes', async () => {
    const page = await open(browser, field(FEW, 'required'));
    const room = page.getByLabel('Room');
    expect(await page.evaluate(`document.getElementById('f').checkValidity()`)).toBe(false);
    await room.focus();
    await page.keyboard.press('k');
    expect(
      await page.evaluate(
        `[new FormData(document.getElementById('f')).get('room'), document.getElementById('f').checkValidity()]`,
      ),
    ).toEqual(['k', true]);
    for (const [scale, height] of [
      ['s', 36],
      ['m', 44],
      ['l', 56],
    ] as const) {
      await room.evaluate((e, value) => e.setAttribute('data-scale', value), scale);
      expect((await room.boundingBox())!.height).toBe(height);
    }
    await page.close();
  });

  test.concurrent('the arrow moves to the other side in right-to-left text', async () => {
    const page = await open(
      browser,
      `<div dir="rtl">${field(FEW)}<div dir="ltr"><select data-tk="select" aria-label="Unit"><option>cm</option></select></div></div>`,
    );
    expect(
      await page.evaluate(
        `[...document.querySelectorAll('select')].map((e) => getComputedStyle(e).getPropertyValue('--_side'))`,
      ),
    ).toEqual(['left', 'right']);
    await page.close();
  });

  test.concurrent('fills a box and fits a narrow place', async () => {
    const page = await open(
      browser,
      `<div style="width:160px"><span data-part="box"><select data-tk="select" aria-label="Room"><option>A very long name of a room in a house</option></select></span></div>`,
    );
    const [outer, inner] = [
      (await page.locator('[data-part=box]').boundingBox())!,
      (await page.locator('select').boundingBox())!,
    ];
    expect(outer.width).toBe(160);
    expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width);
    expect(outer.height).toBe(44);
    await page.close();
  });

  test.runIf(name === 'chromium')('a long list stays on a phone screen, scrolls and is not cut by a tile', async () => {
    const page = await open(
      browser,
      `<div data-tk="surface" data-tone="a" style="background:var(--tk-body);color:var(--tk-ink);filter:var(--tk-shadow);clip-path:inset(0);overflow:hidden;height:120px;padding:10px">${field(many)}</div>`,
      { width: 390, theme: 'keys' },
    );
    const room = page.getByLabel('Room');
    await room.focus();
    await page.keyboard.press('Space');
    await page.waitForFunction(`document.querySelector('select').matches(':open')`);
    await page.waitForTimeout(400);
    const boxes = (await page.evaluate(
      `(() => { const o = [...document.querySelectorAll('option')]; const b = o.map((e) => e.getBoundingClientRect()); return { left: Math.min(...b.map((e) => e.left)), right: Math.max(...b.map((e) => e.right)), hit: document.elementFromPoint(195, b[4].top + 10)?.localName, first: b[0].top }; })()`,
    )) as { left: number; right: number; hit: string; first: number };
    expect(boxes.left).toBeGreaterThanOrEqual(8);
    expect(boxes.right).toBeLessThanOrEqual(382);
    expect(boxes.hit).toBe('option');
    await page.keyboard.press('End');
    await page.waitForTimeout(100);
    const last = (await page.evaluate(
      `document.querySelector('option:last-child').getBoundingClientRect().toJSON()`,
    )) as { top: number; bottom: number };
    expect(last.bottom).toBeLessThanOrEqual(800);
    await page.keyboard.press('Enter');
    expect(await room.inputValue()).toBe('Room number 60');
    await page.close();
  });

  test.runIf(name === 'chromium')('the list takes the paint of the tile and concentric radii', async () => {
    const page = await open(browser, field(FEW, 'data-tone="b"'), { theme: 'keys' });
    expect(
      await page.evaluate(
        `(() => { const s = document.querySelector('select'); const p = getComputedStyle(s, '::picker(select)'); const o = getComputedStyle(s.options[1]); const probe = document.createElement('i'); probe.dataset.tk = 'x'; probe.dataset.tone = 'b'; probe.style.cssText = 'background:var(--tk-body);filter:var(--tk-shadow)'; s.form.append(probe); const q = getComputedStyle(probe); return [p.backgroundImage === q.backgroundImage, p.filter === q.filter, parseFloat(p.borderTopLeftRadius) - parseFloat(p.paddingTop) === parseFloat(o.borderTopLeftRadius)]; })()`,
      ),
    ).toEqual([true, true, true]);
    await page.close();
  });
});
