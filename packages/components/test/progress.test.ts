import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

const HTML = `<div data-tk="measure"><label for="p">Upload</label><span data-part="value">20%</span><progress id="p" data-tk="progress" max="100" value="20">20%</progress></div>
<div id="r" data-tk="ring" role="progressbar" aria-label="Backup" aria-valuenow="1" aria-valuemax="4"><span data-part="value">25%</span></div>`;

vi.setConfig({ testTimeout: 30000 });

describe.each(BROWSERS)('progress in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('writes the value, the text and the paint, and restores the markup', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(
      `window.before = document.getElementById('root').innerHTML; window.bar = UI.progress(p); window.same = UI.progress(p) === bar; bar.set(64)`,
    );
    expect(
      await page.evaluate(
        `[same, p.value, p.getAttribute('aria-valuetext'), p.previousElementSibling.textContent, p.style.getPropertyValue('--tk-progress')]`,
      ),
    ).toEqual([true, 64, '64%', '64%', '0.64']);
    await page.evaluate(`bar.set(null)`);
    expect(await page.evaluate(`[bar.value, p.matches(':indeterminate'), p.hasAttribute('aria-valuetext')]`)).toEqual([
      null,
      true,
      false,
    ]);
    await page.evaluate(`bar.set(300)`);
    expect(await page.evaluate(`[bar.value, p.position]`)).toEqual([100, 1]);
    await page.evaluate(`bar.destroy()`);
    expect(await page.evaluate(`document.getElementById('root').innerHTML === before`)).toBe(true);
    await page.close();
  });

  test.concurrent('the ring keeps ARIA values in step', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(`window.ring = UI.progress(r, { format: (v, max) => v + ' of ' + max }); ring.set(3)`);
    expect(
      await page.evaluate(
        `['aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext'].map((n) => r.getAttribute(n)).concat(r.textContent)`,
      ),
    ).toEqual(['3', '0', '4', '3 of 4', '3 of 4']);
    await page.evaluate(`ring.set(null)`);
    expect(await page.evaluate(`r.hasAttribute('aria-valuenow')`)).toBe(false);
    await page.close();
  });

  test.concurrent('the fill passes through the middle, and jumps with reduced motion', async () => {
    const shown = `parseFloat(getComputedStyle(p).getPropertyValue('--tk-progress'))`;
    const page = await open(browser, HTML);
    await page.evaluate(`window.bar = UI.progress(p)`);
    await page.waitForTimeout(500);
    const seen = (await page.evaluate(
      `(async () => { bar.set(90); const all = []; for (let i = 0; i < 12; i++) { await new Promise(requestAnimationFrame); all.push(${shown}); } return all; })()`,
    )) as number[];
    expect(seen.some((v) => v > 0.21 && v < 0.89)).toBe(true);
    await page.close();
    const calm = await open(browser, HTML, { reducedMotion: 'reduce' });
    await calm.evaluate(`UI.progress(p).set(90)`);
    expect(await calm.evaluate(shown)).toBe(0.9);
    await calm.evaluate(`UI.progress(p).set(null); UI.progress(r).set(null)`);
    expect(await calm.evaluate(`document.getAnimations().filter((a) => a.playState === 'running').length`)).toBe(0);
    await calm.close();
  });
});
