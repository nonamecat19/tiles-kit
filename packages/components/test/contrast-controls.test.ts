import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { PRESETS, launch, lowContrast, open } from './browser.helpers';

vi.setConfig({ testTimeout: 40000 });

const STYLE =
  '<style>.tile,.page{position:relative;width:520px;padding:22px;margin:10px 0}.tile{border-radius:20px;background:var(--tk-body);color:var(--tk-ink)}.row{display:flex;flex-wrap:wrap;gap:16px;align-items:center}[data-tk=range]{width:300px}*,*::before,*::after{transition:none!important}</style>';
const places = (make: (where: string) => string) =>
  STYLE +
  `<div class="page">${make('page')}</div>` +
  ['a', 'b', 'c', 'd']
    .map((t) => `<div class="tile" data-tk="surface" data-tone="${t}">${make(`tile ${t}`)}</div>`)
    .join('');

const words = places(
  (
    w,
  ) => `<div class="row"><div data-tk="tags" data-part="box"><ul data-part="items"><li data-part="tag"><span><span data-text="${w} tag">React</span></span></li></ul><input data-tk="input"></div>
  <div data-part="segments"><label data-tk="choice"><input type="radio" data-tk="radio" checked><span><span data-text="${w} chosen segment">Week</span></span></label><label data-tk="choice"><input type="radio" data-tk="radio"><span><span data-text="${w} segment">Month</span></span></label></div></div>`,
);

const shapes = places(
  (w) => `<div class="row"><div data-tk="rating" role="radiogroup" data-shape="${w} rating">${[1, 2, 3]
    .map((n) => `<input type="radio" name="${w}" value="${n}" aria-label="${n}"${n === 2 ? ' checked' : ''}>`)
    .join('')}</div>
  <div data-tk="range" data-shape="${w} range"><input data-tk="slider" type="range" aria-label="From" value="30"><input data-tk="slider" type="range" aria-label="To" value="70"></div>
  <input type="file" data-tk="file" data-shape="${w} file" aria-label="File">
  ${['date', 'time', 'color'].map((type) => `<input data-tk="input" type="${type}" aria-label="${type}" data-shape="${w} ${type}" style="width:160px">`).join('')}</div>`,
);

const PARTS = [
  ['body', '[data-shape]{opacity:0!important}', 0.015, '1'],
  ['filled stars', '[data-tk=rating] input::after{visibility:hidden}', 0.02, `e.matches('[data-tk=rating]')`],
  ['thumbs', '[data-tk=slider]::-webkit-slider-thumb{visibility:hidden}', 0.005, `e.matches('[data-tk=range]')`],
  [
    'picker icon',
    '[data-shape]::-webkit-calendar-picker-indicator{visibility:hidden}',
    0.005,
    `e.matches('[type=date],[type=time]')`,
  ],
] as const;

async function weak(browser: Browser, theme: string, mode: string): Promise<string[]> {
  const page = await open(browser, shapes, { theme, mode });
  await page.evaluate('UI.mount()');
  const shot = async () => (await page.screenshot({ fullPage: true })).toString('base64');
  const whole = await shot();
  const found: string[] = [];
  for (const [part, css, least, only] of PARTS) {
    const style = await page.addStyleTag({ content: css });
    const without = await shot();
    await style.evaluate((e) => (e as unknown as { remove(): void }).remove());
    found.push(
      ...((await page.evaluate(`(async () => {
        const read = async (data) => { const image = new Image(); image.src = 'data:image/png;base64,' + data; await image.decode(); const c = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }).getContext('2d', { willReadFrequently: true }); c.drawImage(image, 0, 0); return c; };
        const one = await read('${whole}'), two = await read('${without}');
        const lum = (d, i) => [0, 1, 2].map((n) => d[i + n] / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, n) => s + v * [.2126, .7152, .0722][n], 0);
        return [...document.querySelectorAll('[data-shape]')].filter((e) => ${only}).flatMap((e) => {
          const b = e.getBoundingClientRect(), box = [b.left, b.top + scrollY, b.width, b.height].map(Math.round);
          const x = one.getImageData(...box).data, y = two.getImageData(...box).data;
          let clear = 0;
          for (let i = 0; i < x.length; i += 4) { const p = lum(x, i), q = lum(y, i); if ((Math.max(p, q) + .05) / (Math.min(p, q) + .05) >= 3) clear++; }
          const share = clear / (x.length / 4);
          return share < ${least} ? [e.dataset.shape + ' ${part}: ' + share.toFixed(4)] : [];
        });
      })()`)) as string[]),
    );
  }
  await page.close();
  return found;
}

let browser: Browser;
beforeAll(async () => {
  browser = await launch('chromium');
}, 60000);
afterAll(() => browser.close());

test.concurrent.each(PRESETS)('%s %s: tags and segments read at 4.5:1', async (theme, mode) => {
  const low = await lowContrast(browser, words, theme, mode);
  expect(low.map(([n, v]) => `${n}: ${v}`)).toEqual([]);
});

test.concurrent.each(PRESETS)('%s %s: stars, thumbs, icons and outlines stand out at 3:1', async (theme, mode) => {
  expect(await weak(browser, theme, mode)).toEqual([]);
});
