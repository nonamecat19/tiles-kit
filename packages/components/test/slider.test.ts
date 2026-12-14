import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

const HTML = `<form id="f"><div data-tk="field" id="box"><label>Volume</label><output data-part="value">?</output><input data-tk="slider" type="range" min="20" max="120" step="10" value="70" list="marks"><datalist id="marks"><option value="20">Low</option><option value="45">Mid</option><option value="120">High</option></datalist><p data-part="hint">In percent</p></div></form>`;
const START = `window.s = document.querySelector('input'); window.before = document.getElementById('box').outerHTML; window.api = UI.slider(s, { format: (v) => v + ' %' }); window.look = () => [s.style.getPropertyValue('--_v'), document.querySelector('output').textContent, s.getAttribute('aria-valuetext')]`;

describe.each(BROWSERS)('slider in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('follows keys, code, limits and form reset', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(START);
    const look = () => page.evaluate('look()');
    expect(await look()).toEqual(['0.5', '70 %', '70 %']);
    await page.getByLabel('Volume').press('ArrowRight');
    expect(await look()).toEqual(['0.6', '80 %', '80 %']);
    await page.evaluate(`void (s.value = '120')`);
    expect(await look()).toEqual(['1', '120 %', '120 %']);
    await page.evaluate(`void (s.valueAsNumber = 20)`);
    expect(await look()).toEqual(['0', '20 %', '20 %']);
    await page.evaluate(`s.stepUp(3)`);
    expect(await look()).toEqual(['0.3', '50 %', '50 %']);
    await page.evaluate(`void (s.max = '80')`);
    expect(await look()).toEqual(['0.5', '50 %', '50 %']);
    await page.evaluate(`document.getElementById('f').reset()`);
    await page.waitForFunction(`look()[1] === '70 %'`);
    await page.close();
  });

  test.concurrent('links the label and hint, places marks, destroy restores the markup', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(START);
    expect(
      await page.evaluate(
        `[UI.slider(s) === api, s.labels[0].textContent, document.getElementById(s.getAttribute('aria-describedby')).textContent, [...s.list.options].map((o) => o.style.getPropertyValue('--_at')).join()]`,
      ),
    ).toEqual([true, 'Volume', 'In percent', '0,0.25,0.75']);
    await page.evaluate(`api.destroy()`);
    expect(await page.evaluate(`document.getElementById('box').outerHTML === before`)).toBe(true);
    await page.evaluate(`void (s.value = '120')`);
    expect(
      await page.evaluate(`[s.value, s.hasAttribute('style'), Object.hasOwn(s, 'value'), Object.hasOwn(s, 'stepUp')]`),
    ).toEqual(['120', false, false, false]);
    await page.close();
  });

  test.concurrent('the format changes on a live element and refresh() reads the markup again', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(START);
    await page.evaluate(`api.set({ format: (v) => v + ' dB' })`);
    expect(await page.evaluate('look()')).toEqual(['0.5', '70 dB', '70 dB']);
    await page.evaluate(`api.set({ format: undefined })`);
    expect(await page.evaluate('look()')).toEqual(['0.5', '70', null]);
    await page.evaluate(`s.list.options[1].setAttribute('value', '70')`);
    expect(await page.evaluate(`[api.refresh() === api, s.list.options[1].style.getPropertyValue('--_at')]`)).toEqual([
      true,
      '0.5',
    ]);
    await page.close();
  });

  test.concurrent('marks sit under the thumb in both directions and dragging reaches the ends', async () => {
    for (const theme of ['masonry', 'keys', 'pearl']) {
      for (const dir of ['ltr', 'rtl']) {
        const page = await open(browser, `<div dir="${dir}" style="width:400px">${HTML}</div>`, { theme });
        await page.evaluate(START);
        await page.evaluate(`void (s.step = '1')`);
        const box = (await page.locator('input').boundingBox())!;
        const at = { masonry: 15, keys: 24, pearl: 22 }[theme]!;
        const y = box.y + box.height / 2;
        const spots = (await page.evaluate(
          `[...s.list.options].map((o) => { const b = o.getBoundingClientRect(); return b.left + b.width / 2; })`,
        )) as number[];
        const ends = [box.x + at, box.x + box.width - at];
        expect(
          Math.abs(Math.min(...spots) - ends[0]!) + Math.abs(Math.max(...spots) - ends[1]!),
          `${theme} ${dir} ends`,
        ).toBeLessThan(2);
        const middle = dir === 'ltr' ? 0.25 : 0.75;
        expect(
          Math.abs(spots[1]! - (ends[0]! + middle * (ends[1]! - ends[0]!))),
          `${theme} ${dir} middle`,
        ).toBeLessThan(1.5);
        for (const [i, value] of [20, 45, 120].entries()) {
          await page.mouse.click(spots[i]!, y);
          expect(
            Math.abs(Number(await page.evaluate('s.value')) - value),
            `${theme} ${dir} ${value}`,
          ).toBeLessThanOrEqual(4);
        }
        await page.mouse.move(spots[1]!, y);
        await page.mouse.down();
        await page.mouse.move(dir === 'ltr' ? box.x + box.width : box.x, y, { steps: 4 });
        await page.mouse.up();
        expect(await page.evaluate('s.value')).toBe('120');
        await page.close();
      }
    }
  });
});
