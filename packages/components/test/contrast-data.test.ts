import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { PRESETS, launch, lowContrast, open } from './browser.helpers';

const parts = (
  at: string,
) => `<div class="s"><div data-tk="measure"><span data-part="label" data-text="${at} progress label">Upload</span><span data-part="value" data-text="${at} progress value">64%</span><progress data-tk="progress" data-shape="${at} progress" value=".64"></progress></div>
<ul data-tk="list"><li><a href="#" data-part="row" aria-current="page"><span data-part="body"><span data-part="name"><span data-text="${at} current">Kitchen</span></span><span data-part="note"><span data-text="${at} current note">Four</span></span></span><span data-part="end"><span data-text="${at} current end">12</span></span></a></li><li data-part="row"><span data-part="body"><span data-part="name"><span data-text="${at} name">Hall</span></span><span data-part="note"><span data-text="${at} note">Two</span></span></span></li></ul>
<figure data-tk="bars" data-scale="s"><ul data-part="plot" style="--tk-n:3"><li data-part="bar" style="--tk-to:.8" data-shape="${at} bar"><span data-part="label" data-text="${at} bar label">Mon</span><span data-part="value" data-text="${at} bar value">80</span></li><li data-part="bar" data-hot style="--tk-to:.6" data-shape="${at} hot bar"><span data-part="label" data-text="${at} hot label">Tue</span><span data-part="value" data-text="${at} hot value">60</span></li></ul></figure></div>`;
const edge = (at: string) =>
  `<div class="s edge"><div data-tk="measure"><span data-part="label">Upload</span><span data-part="value" data-text="${at} progress value at the edge">64%</span><progress data-tk="progress" value=".64"></progress></div><figure data-tk="bars" data-scale="s"><ul data-part="plot" style="--tk-n:3">${[0.8, 0.5, 0.6].map((to, i) => `<li data-part="bar" style="--tk-to:${to}"><span data-part="label"><span data-text="${at} bar label ${i} at the edge">Mon</span></span><span data-part="value" data-text="${at} bar value ${i} at the edge">80</span></li>`).join('')}</ul></figure></div>`;
const HTML = `<style>.edge{margin:14px 0 0 auto}.s{display:grid;gap:14px;width:240px}.tile{position:relative;width:420px;border-radius:20px;background:var(--tk-body);color:var(--tk-ink);padding:22px;margin:10px 0}figure{margin:0}</style>${parts('page')}${['a', 'b', 'c', 'd'].map((t) => `<div class="tile" data-tk="surface" data-tone="${t}">${parts(t)}${edge(t)}</div>`).join('')}`;

vi.setConfig({ testTimeout: 30000 });
let browser: Browser;
beforeAll(async () => {
  browser = await launch('chromium');
}, 60000);
afterAll(() => browser.close());

test.concurrent.each(PRESETS)('%s %s: text reads at 4.5:1', async (theme, mode) => {
  const low = await lowContrast(browser, HTML, theme, mode);
  expect(low.map(([n, v]) => `${n}: ${v}`)).toEqual([]);
});

test.concurrent.each(PRESETS)('%s %s: the fill, the track and the bars are visible at 3:1', async (theme, mode) => {
  const page = await open(browser, HTML, { theme, mode });
  const shot = (await page.screenshot({ fullPage: true })).toString('base64');
  const low = await page.evaluate(`(async () => {
    const image = new Image(); image.src = 'data:image/png;base64,${shot}'; await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const c = canvas.getContext('2d', { willReadFrequently: true }); c.drawImage(image, 0, 0);
    const lum = (p) => [0, 1, 2].map((i) => p[i] / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
    const ratio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    const strip = (x, y, w, h) => { const d = c.getImageData(Math.round(x), Math.round(y), w, h).data; return Array.from({ length: w * h }, (_, i) => lum(d.slice(i * 4, i * 4 + 3))); };
    const best = (all, from) => Math.max(...all.map((v) => ratio(v, from)));
    const out = [];
    for (const e of document.querySelectorAll('[data-shape]')) {
      const b = e.getBoundingClientRect(), top = b.top + scrollY, name = e.dataset.shape;
      if (e.matches('progress')) {
        const end = b.left + b.width * .64, across = strip(end - 5, top + 6, 10, 1);
        out.push([name + ' end', Math.max(...across.map((v) => best(across, v)))]);
        const edge = strip(b.left + b.width * .82, top - 3, 1, 7);
        out.push([name + ' track', best(edge.slice(3), edge[0])]);
      } else {
        const area = parseFloat(getComputedStyle(e.parentNode).gridTemplateRows), to = +e.style.getPropertyValue('--tk-to'), y = top + area * (1 - to);
        const cap = strip(b.left + b.width / 2 - 16, y - 2, 1, 6);
        out.push([name, best(cap.slice(1), cap[0])]);
      }
    }
    return out.filter(([, v]) => v < 3).map(([n, v]) => n + ': ' + v.toFixed(2));
  })()`);
  expect(low).toEqual([]);
  await page.close();
});
