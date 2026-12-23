import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch, open, quiet } from './browser.helpers';

const HTML = `<div data-tk="measure"><label for="p">Upload</label><span data-part="value">20%</span><progress id="p" data-tk="progress" max="100" value="20">20%</progress></div>
<div id="r" data-tk="ring" role="progressbar" aria-label="Backup" aria-valuenow="1" aria-valuemax="4"><span data-part="value">25%</span></div>`;

describe.each(BROWSERS)('progress in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('writes the value, the text and the paint, and restores the markup', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(
      `window.before = document.getElementById('root').innerHTML; window.bar = UI.progress(p); window.same = UI.progress(p) === bar; bar.set({ value: 64 })`,
    );
    expect(
      await page.evaluate(
        `[same, p.value, p.getAttribute('aria-valuetext'), p.previousElementSibling.textContent, p.style.getPropertyValue('--tk-progress')]`,
      ),
    ).toEqual([true, 64, '64%', '64%', '0.64']);
    await page.evaluate(`bar.set({ value: null })`);
    expect(await page.evaluate(`[bar.value, p.matches(':indeterminate'), p.hasAttribute('aria-valuetext')]`)).toEqual([
      null,
      true,
      false,
    ]);
    await page.evaluate(`bar.set({ value: 300 })`);
    expect(await page.evaluate(`[bar.value, p.position]`)).toEqual([100, 1]);
    await page.evaluate(`bar.destroy()`);
    expect(await page.evaluate(`document.getElementById('root').innerHTML === before`)).toBe(true);
    await page.close();
  });

  test.concurrent('the ring keeps ARIA values in step', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(
      `window.ring = UI.progress(r, { format: (v, max) => v + ' of ' + max }); ring.set({ value: 3 })`,
    );
    expect(
      await page.evaluate(
        `['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext'].map((n) => r.getAttribute(n)).concat(r.textContent)`,
      ),
    ).toEqual(['3', '0', '4', '3 of 4', '3 of 4']);
    await page.evaluate(`ring.set({ value: null })`);
    expect(await page.evaluate(`r.hasAttribute('aria-valuenow')`)).toBe(false);
    await page.close();
  });

  test.concurrent(
    'options merge, undefined goes back to the markup, format and language change on a live element',
    async () => {
      const page = await open(browser, HTML);
      const look = `[bar.value, bar.max, p.getAttribute('aria-valuetext'), p.previousElementSibling.textContent]`;
      await page.evaluate(`window.bar = UI.progress(p, { value: null, waiting: 'Waiting' })`);
      expect(await page.evaluate(look)).toEqual([null, 100, 'Waiting', 'Waiting']);
      await page.evaluate(`UI.progress(p, { waiting: 'Warten' })`);
      expect(await page.evaluate(look)).toEqual([null, 100, 'Warten', 'Warten']);
      await page.evaluate(`bar.set({ value: undefined })`);
      expect(await page.evaluate(look)).toEqual([20, 100, '20%', '20%']);
      await page.evaluate(`bar.set({ value: 5, max: 10 }).set({ format: { minimumFractionDigits: 1 }, locale: 'de' })`);
      expect(await page.evaluate(look)).toEqual([5, 10, '5,0', '5,0']);
      await page.evaluate(`bar.set({ waiting: 'Moment' })`);
      expect(await page.evaluate(look)).toEqual([5, 10, '5,0', '5,0']);
      await page.evaluate(`bar.set({ max: undefined, format: undefined, locale: undefined })`);
      expect(await page.evaluate(look)).toEqual([5, 100, '5%', '5%']);
      await page.close();
    },
  );

  test.concurrent('the fill passes through the middle, and jumps with reduced motion', async () => {
    const shown = `parseFloat(getComputedStyle(p).getPropertyValue('--tk-progress'))`;
    const page = await open(browser, HTML);
    await page.evaluate(`window.bar = UI.progress(p)`);
    await quiet(page);
    const seen = (await page.evaluate(
      `(() => { bar.set({ value: 90 }); const all = p.getAnimations({ subtree: true }); return [0, 200, 400].map((ms) => { for (const a of all) { a.pause(); a.currentTime = ms; } return ${shown}; }); })()`,
    )) as number[];
    expect(seen[0]).toBeCloseTo(0.2, 3);
    expect(seen[1]).toBeGreaterThan(0.21);
    expect(seen[1]).toBeLessThan(0.89);
    expect(seen[2]).toBeCloseTo(0.9, 3);
    await page.close();
    const calm = await open(browser, HTML, { reducedMotion: 'reduce' });
    await calm.evaluate(`UI.progress(p).set({ value: 90 })`);
    expect(await calm.evaluate(shown)).toBe(0.9);
    await calm.evaluate(`UI.progress(p).set({ value: null }); UI.progress(r).set({ value: null })`);
    expect(await calm.evaluate(`document.getAnimations().filter((a) => a.playState === 'running').length`)).toBe(0);
    await calm.close();
  });
});
