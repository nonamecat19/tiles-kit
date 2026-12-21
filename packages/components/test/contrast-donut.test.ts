import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { PRESETS, launch, lowContrast, open } from './browser.helpers';

const TONES = ['a', 'b', 'c', 'd'];
const PLACES = ['page', ...TONES];
const SLOTS = [1, 2, 3, 4, 5, 6, 7, 8];

const text = (at: string) =>
  `<figure data-tk="donut" data-scale="s"><figcaption><span data-text="${at} caption">Spending</span></figcaption><div data-part="plot"><div data-part="disc"><div data-part="center"><span data-part="value" style="--tk-n:4" data-text="${at} middle">$278</span><span data-part="label" data-text="${at} middle label">May</span></div></div><ul data-part="legend"><li data-part="item"><span data-part="swatch" data-slot="1"></span><span data-part="label" data-text="${at} label">Rent</span> <span data-part="value" data-text="${at} value">1,200</span> <span data-part="share" data-text="${at} share">43%</span></li><li data-part="item" data-active data-selected><span data-part="swatch" data-slot="2"></span><span data-part="label" data-text="${at} active label">Food</span> <span data-part="value" data-text="${at} active value">640</span></li></ul></div></figure><figure data-tk="donut" data-scale="s"><div data-part="plot"><div data-part="disc"><span data-part="tip" data-shown style="left:0;top:20%"><span data-text="${at} tip">Rent 43%</span></span></div></div></figure>`;
const place = (at: string, body: string) =>
  at === 'page' ? body : `<div class="tile" data-tk="surface" data-tone="${at}">${body}</div>`;
const STYLE = `<style>.tile{position:relative;width:420px;border-radius:20px;background:var(--tk-body);color:var(--tk-ink);padding:22px;margin:10px 0}</style>`;

vi.setConfig({ testTimeout: 40000 });
let browser: Browser;
beforeAll(async () => {
  browser = await launch('chromium');
}, 60000);
afterAll(() => browser.close());

test.concurrent.each(PRESETS)('%s %s: text reads at 4.5:1', async (theme, mode) => {
  const low = await lowContrast(browser, STYLE + PLACES.map((at) => place(at, text(at))).join(''), theme, mode);
  expect(low.map(([name, value]) => `${name}: ${value}`)).toEqual([]);
});

test.concurrent.each(PRESETS)(
  '%s %s: the outline is visible at 3:1 and the patterns differ without color',
  async (theme, mode) => {
    const HTML =
      STYLE +
      PLACES.map((at) =>
        place(
          at,
          `<figure id="${at}" data-tk="donut"></figure><div data-tk="donut" style="display:block">${['', ...TONES]
            .map(
              (tone) =>
                `<div>${SLOTS.map((slot) => `<span data-part="swatch" style="display:inline-block" data-slot="${slot}"${tone && ` data-tone="${tone}"`}></span>`).join(' ')}</div>`,
            )
            .join('')}</div>`,
        ),
      ).join('');
    const page = await open(browser, HTML, { theme, mode, reducedMotion: 'reduce' });
    await page.evaluate(
      `for (const id of ${JSON.stringify(PLACES)}) UI.donut('#' + id, { label: id, data: [5, 4, 3, 2].map((value, i) => ({ label: 'i' + i, value })) })`,
    );
    const shot = (await page.screenshot({ fullPage: true })).toString('base64');
    const faults = await page.evaluate(`(async () => {
      const image = new Image(); image.src = 'data:image/png;base64,${shot}'; await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
      const c = canvas.getContext('2d', { willReadFrequently: true }); c.drawImage(image, 0, 0);
      const lum = (p) => [0, 1, 2].map((i) => p[i] / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
      const area = (x, y, w, h) => { const d = c.getImageData(Math.round(x), Math.round(y), w, h).data; return Array.from({ length: w * h }, (_, i) => lum(d.slice(i * 4, i * 4 + 3))); };
      const ratio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      const out = [];
      for (const id of ${JSON.stringify(PLACES)}) {
        const box = document.getElementById(id).querySelector('[data-part=disc]').getBoundingClientRect();
        for (const turn of [.1, .5, .7, .95]) {
          const line = [];
          for (let r = .485; r > .455; r -= .0025) line.push(area(box.left + box.width * (.5 + r * Math.sin(turn * 2 * Math.PI)), box.top + scrollY + box.height * (.5 - r * Math.cos(turn * 2 * Math.PI)), 1, 1)[0]);
          const best = Math.max(...line.map((v) => ratio(v, line[0])));
          if (best < 3) out.push(id + ' arc at ' + turn + ': ' + best.toFixed(2));
        }
      }
      for (const row of document.querySelectorAll('div:has(> [data-part=swatch])')) {
        const tiles = [...row.children].map((e) => { const b = e.getBoundingClientRect(); return area(b.left + 4, b.top + scrollY + 4, 12, 12).map((v) => 1.055 * v ** (1 / 2.4)); });
        for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) {
          const gap = tiles[i].reduce((sum, v, n) => sum + Math.abs(v - tiles[j][n]), 0) / tiles[i].length;
          if (gap < .04) out.push('patterns ' + (i + 1) + ' and ' + (j + 1) + ' on ' + (row.closest('.tile')?.dataset.tone ?? 'page') + ' with ' + (row.firstChild.dataset.tone ?? 'no tone') + ': ' + gap.toFixed(3));
        }
      }
      return out;
    })()`);
    expect(faults).toEqual([]);
    await page.close();
  },
);

test('forced colors keep the arcs, their patterns and the text', async () => {
  const context = await browser.newContext({ forcedColors: 'active', reducedMotion: 'reduce' });
  const page = await open(
    context as unknown as Browser,
    `<figure id="f" data-tk="donut"><figcaption>S</figcaption></figure>`,
  );
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  const seen = await page.evaluate(`(() => {
    UI.donut(f, { data: [{ label: 'a', value: 2 }, { label: 'b', value: 1 }, { label: 'c', value: 1, tone: 'a' }] });
    const arcs = [...document.querySelectorAll('[data-part=arc]')];
    const probe = document.body.appendChild(document.createElement('i')); probe.style.color = 'CanvasText';
    const ink = getComputedStyle(probe).color;
    return [arcs.every((arc) => getComputedStyle(arc, '::after').backgroundColor === ink), new Set(arcs.map((arc) => getComputedStyle(arc, '::before').backgroundImage)).size];
  })()`);
  expect(seen).toEqual([true, 3]);
  await context.close();
});
