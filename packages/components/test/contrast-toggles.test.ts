import { afterAll, beforeAll, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { PRESETS, launch, lowContrast, open } from './browser.helpers';

const STYLE =
  '<style>.tile,.page{position:relative;width:420px;padding:22px;margin:10px 0}.tile{border-radius:20px;background:var(--tk-body);color:var(--tk-ink)}.row{display:flex;gap:24px;align-items:center;margin-bottom:16px}*,*::before,*::after{transition:none!important}</style>';
const places = (make: (where: string) => string) =>
  STYLE +
  `<div class="page">${make('page')}</div>` +
  ['a', 'b', 'c', 'd']
    .map((t) => `<div class="tile" data-tk="surface" data-tone="${t}">${make(`tile ${t}`)}</div>`)
    .join('');

const words = places(
  (w) => `<fieldset data-tk="choices"><legend><span data-text="${w} legend">Rooms</span></legend>
  <label data-tk="choice"><input type="checkbox" data-tk="checkbox" aria-invalid="true"><span><span data-text="${w} label">Kitchen</span></span><span data-part="hint"><span data-text="${w} hint">Two walls</span></span></label>
  <p data-part="error"><span data-text="${w} error">Pick one</span></p></fieldset>
  <div data-tk="field"><label>Note</label><textarea data-tk="input"></textarea><p data-part="count"><span data-text="${w} count">12 characters left</span></p></div>`,
);

const shapes = places(
  (w) =>
    `<div class="row">${['checkbox', 'radio', 'switch']
      .flatMap((kind) =>
        ['off', 'on', ...(kind === 'checkbox' ? ['mixed'] : [])].map(
          (state) =>
            `<input aria-label="${kind}" type="${kind === 'radio' ? 'radio' : 'checkbox'}" data-tk="${kind}" data-shape="${w} ${kind} ${state}"${state === 'on' ? ' checked' : ''}>`,
        ),
      )
      .join('')}</div>`,
);

const PARTS = [
  ['body', '[data-shape]{opacity:0!important}', 0.1, '1'],
  [
    'mark',
    '[data-shape]:not([data-tk=switch])::before{visibility:hidden}',
    0.06,
    `!e.matches('[data-tk=switch]') && (e.checked || e.indeterminate)`,
  ],
  ['thumb', '[data-tk=switch]::after{visibility:hidden}', 0.04, `e.matches('[data-tk=switch]')`],
] as const;

async function weakShapes(browser: Browser, theme: string, mode: string): Promise<string[]> {
  const page = await open(browser, shapes, { theme, mode });
  await page.evaluate(`document.querySelectorAll('[data-shape$=mixed]').forEach((e) => { e.indeterminate = true; })`);
  const shot = async () => (await page.screenshot({ fullPage: true })).toString('base64');
  const whole = await shot();
  const weak: string[] = [];
  for (const [part, css, least, only] of PARTS) {
    const style = await page.addStyleTag({ content: css });
    const without = await shot();
    await style.evaluate((e) => (e as unknown as { remove(): void }).remove());
    weak.push(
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
          return share < ${least} ? [e.dataset.shape + ' ${part}: ' + share.toFixed(3)] : [];
        });
      })()`)) as string[]),
    );
  }
  await page.close();
  return weak;
}

let browser: Browser;
beforeAll(async () => {
  browser = await launch('chromium');
}, 60000);
afterAll(() => browser.close());

test.concurrent.each(PRESETS)('%s %s: labels, hints and the counter read at 4.5:1', async (theme, mode) => {
  const low = await lowContrast(browser, words, theme, mode);
  expect(low.map(([n, v]) => `${n}: ${v}`)).toEqual([]);
});

test.concurrent.each(PRESETS)('%s %s: boxes, marks and thumbs stand out at 3:1', async (theme, mode) => {
  expect(await weakShapes(browser, theme, mode)).toEqual([]);
});
