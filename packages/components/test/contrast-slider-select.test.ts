import { afterAll, beforeAll, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { PRESETS, launch, lowContrast, open } from './browser.helpers';

const select = (attributes: string, text: string) =>
  `<span class="spot"><select data-tk="select" aria-label="Room" ${attributes}><option></option></select><span data-text="${text}">Kitchen</span></span>`;
const texts = (where: string) =>
  `${select('', `${where} select`)}<div data-tk="field"><label><span data-text="${where} label">Volume</span></label><output data-part="value"><span data-text="${where} value">64</span></output><input data-tk="slider" type="range"><datalist><option value="0"><span></span></option></datalist></div>`;
const surfaces = (inside: (where: string) => string) =>
  `${inside('page')}${['a', 'b', 'c', 'd'].map((t) => `<div class="tile" data-tk="surface" data-tone="${t}">${inside(`tile ${t}`)}</div>`).join('')}`;
const STYLE = `<style>.tile{width:420px;border-radius:20px;background:var(--tk-body);color:var(--tk-ink);padding:22px;margin:10px 0}.spot{position:relative;display:block;margin-bottom:12px}.spot>[data-text]{position:absolute;left:20px;top:12px;color:var(--tk-field-ink,var(--tk-ink,var(--tk-ink0)))}[data-tk=slider]{width:360px;margin-bottom:16px}</style>`;

let browser: Browser;
beforeAll(async () => {
  browser = await launch('chromium');
}, 60000);
afterAll(() => browser.close());

test.concurrent.each(PRESETS)('%s %s text reads at 4.5:1', async (theme, mode) => {
  const tones = ['a', 'b', 'c', 'd']
    .map(
      (t) =>
        `<span class="spot"><select data-tk="select" data-tone="${t}" aria-label="Room"><option></option></select><span data-tone="${t}" style="color:var(--tk-ink)" data-text="tone ${t}">Kitchen</span></span>`,
    )
    .join('');
  const low = await lowContrast(browser, STYLE + tones + surfaces(texts), theme, mode);
  expect(low.map(([n, v]) => `${n}: ${v}`)).toEqual([]);
});

test.concurrent.each(PRESETS)('%s %s slider parts stand out at 3:1', async (theme, mode) => {
  const page = await open(
    browser,
    STYLE +
      surfaces(
        (where) =>
          `<input data-tk="slider" type="range" value="50" aria-label="${where}"><input data-tk="slider" data-still type="range" value="50" aria-label="${where} without JS">`,
      ),
    { theme, mode },
  );
  await page.evaluate(`document.querySelectorAll('[data-tk=slider]:not([data-still])').forEach((e) => UI.slider(e))`);
  const spots = await page.evaluate(`[...document.querySelectorAll('[data-tk=slider]')].map((e) => {
    const b = e.getBoundingClientRect(), probe = document.createElement('i'); probe.style.cssText = 'position:absolute;width:var(--tk-thumb-w);height:var(--tk-track-h);left:var(--tk-thumb-x);top:var(--tk-thumb-y);line-height:0;border-top:0 solid;min-height:0'; e.parentElement.append(probe);
    const c = getComputedStyle(probe), thumb = document.createElement('i'); thumb.style.cssText = 'position:absolute;height:var(--tk-thumb-h)'; e.parentElement.append(thumb);
    const out = { name: e.ariaLabel, still: e.hasAttribute('data-still'), x: b.left, y: b.top + scrollY, w: b.width, h: b.height, tw: parseFloat(c.width), track: parseFloat(c.height), x0: parseFloat(c.left) || 0, y0: parseFloat(c.top) || 0, th: parseFloat(getComputedStyle(thumb).height) };
    probe.remove(); thumb.remove(); return out; })`);
  const shot = (await page.screenshot({ fullPage: true })).toString('base64');
  const low = await page.evaluate(`(async () => {
    const image = new Image(); image.src = 'data:image/png;base64,${shot}'; await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const c = canvas.getContext('2d', { willReadFrequently: true }); c.drawImage(image, 0, 0);
    const lum = (x, y) => { const p = c.getImageData(Math.round(x), Math.round(y), 1, 1).data; return [0, 1, 2].map((i) => p[i] / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0); };
    const ratio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    const step = (from, to, x, y, dx, dy) => { let best = 1; const line = []; for (let i = from; i <= to; i++) line.push(lum(x + i * dx, y + i * dy)); for (const a of line) for (const b of line) best = Math.max(best, ratio(a, b)); return +best.toFixed(2); };
    const out = [];
    for (const s of ${JSON.stringify(spots)}) {
      const mid = s.x + s.w / 2, cy = s.y + s.h / 2, inside = Math.max(0, -s.x0), top = cy - s.track / 2;
      const test = (what, value) => value < 3 && out.push(s.name + ' ' + what + ': ' + value);
      test('track edge', step(-3, 3, s.x + s.w * .85, top, 0, 1));
      if (inside) {
        test('thumb', step(-3, 3, mid - s.tw / 2, cy, 1, 0));
        if (!s.still) test('fill edge', step(-4, 4, mid + s.tw / 2 + inside, cy, 1, 0));
      } else test('thumb', step(-4, 4, mid, cy - s.th / 2 + s.y0, 0, 1));
    }
    return out;
  })()`);
  await page.close();
  expect(low).toEqual([]);
});
