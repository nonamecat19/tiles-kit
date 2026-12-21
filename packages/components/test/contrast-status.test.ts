import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { PRESETS, launch, lowContrast, open } from './browser.helpers';

const TONES = ['a', 'b', 'c', 'd'];
const KINDS = ['done', 'warning', 'error'];
const tiles = (parts: (at: string) => string) =>
  `<style>[data-tk]{transition:none!important}.tile{position:relative;width:640px;border-radius:20px;background:var(--tk-body);color:var(--tk-ink);padding:22px;margin:10px 0}[data-tk=notice],[data-tk=notification],[data-tk=menu]{width:200px;margin:4px 0}[data-tk=stat],[data-tk=field]{margin:10px 0}</style>
  ${parts('page')}${TONES.map((tone) => `<div class="tile" data-tk="surface" data-tone="${tone}">${parts(`tile ${tone}`)}</div>`).join('')}`;

const text = (name: string, words = 'Text') => `<span data-text="${name}">${words}</span>`;
const words = (at: string) =>
  KINDS.map((kind) => {
    const is = `data-kind="${kind}"`;
    const name = `${at} ${kind}`;
    return [
      ...['', 'soft', 'line', 'plain', 'hot'].flatMap((look) => [
        `<span data-tk="badge" ${is} ${look && `data-look="${look}"`}>${text(`${name} badge ${look}`, '87')}</span>`,
        `<button data-tk="button" ${is} ${look && `data-look="${look}"`}>${text(`${name} button ${look}`)}</button>`,
        `<button data-tk="button" ${is} ${look && `data-look="${look}"`} aria-pressed="true">${text(`${name} pressed ${look}`)}</button>`,
      ]),
      `<div data-tk="notice" ${is}><div data-part="content"><p data-part="title">${text(`${name} title`)}</p><div data-part="text">${text(`${name} text`)}</div></div></div>`,
    ].join(' ');
  }).join(' ') +
  `<div data-tk="stat"><span data-part="delta" data-trend="up">${text(`${at} delta`)}</span></div>
  <div data-tk="field"><input data-tk="input" aria-invalid="true"><p data-part="error">${text(`${at} field error`)}</p></div>`;

const shapes = (at: string) =>
  KINDS.map((kind) => {
    const is = (name: string, size: number) =>
      `data-kind="${kind}" data-mark="${at} ${kind} ${name}" data-size="${size}"`;
    const own = (name: string, size: number) =>
      `<span data-part="mark" data-mark="${at} ${kind} ${name}" data-size="${size}"></span>`;
    return [
      `<span data-tk="dot" data-scale="s" ${is('small dot', 10)}></span>`,
      `<span data-tk="dot" ${is('dot', 14)}></span>`,
      ...['soft', 'line', 'plain'].map(
        (look) =>
          `<span data-tk="badge" data-kind="${kind}" data-look="${look}">${own(`${look} badge mark`, 14)}</span>`,
      ),
      `<span data-tk="badge" data-kind="${kind}">${own('solid badge mark', 14)}</span>`,
      `<span data-tk="badge" ${is('badge', 48)} style="width:40px"></span>`,
      `<button data-tk="button" ${is('button', 100)} style="width:80px"></button>`,
      `<button data-tk="button" data-look="soft" ${is('soft button', 100)} style="width:80px"></button>`,
      `<button data-tk="button" data-look="line" ${is('line button', 100)} style="width:80px"></button>`,
      `<button data-tk="button" data-look="plain" ${is('plain button', 11)}></button>`,
      `<div data-tk="notice" ${is('notice', 200)}></div>`,
      `<div data-tk="notice" data-kind="${kind}">${own('notice mark', 20)}</div>`,
      ...['', ...TONES].map(
        (tone) =>
          `<div data-tk="notification" data-kind="${kind}" ${tone && `data-tone="${tone}"`}><svg data-part="icon" viewBox="0 0 24 24" data-mark="${at} ${kind} notification ${tone}" data-size="16"><path d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18"/><path d="M8 12.500l2.800 2.800L16 9.500"/></svg></div>`,
      ),
      `<div data-tk="stat"><span data-part="delta" data-trend="up" ${is('delta', 16)}></span></div>`,
    ].join(' ');
  }).join(' ') +
  `<div data-tk="field"><input data-tk="input" aria-invalid="true"><p data-part="error" data-mark="${at} field error" data-size="16"></p></div>
  ${TONES.map((tone) => `<div data-tk="menu" data-tone="${tone}" popover style="display:flex;position:static"><div data-part="panel"><button data-part="item" data-danger data-mark="${at} menu ${tone}" data-size="18"></button></div></div>`).join('')}`;

vi.setConfig({ testTimeout: 60000 });
let browser: Browser;
beforeAll(async () => {
  browser = await launch('chromium');
}, 60000);
afterAll(() => browser.close());

test.concurrent.each(PRESETS)('%s %s: text on and beside a status color reads at 4.5:1', async (theme, mode) => {
  const html = tiles(words);
  const held =
    "<style>[data-tk=button]:is(:not([data-look]),[data-look=hot],[aria-pressed='true'])::before{opacity:.14!important}</style>";
  const low = [
    ...(await lowContrast(browser, html, theme, mode)),
    ...(await lowContrast(browser, html + held, theme, mode)),
  ];
  expect(low.map(([name, value]) => `${name}: ${value}`)).toEqual([]);
});

test.concurrent.each(PRESETS)('%s %s: every mark and edge stands out at 3:1', async (theme, mode) => {
  const page = await open(browser, tiles(shapes), { theme, mode });
  const shoot = async () => (await page.screenshot({ fullPage: true })).toString('base64');
  const seen = await shoot();
  await page.addStyleTag({ content: '[data-mark]{visibility:hidden!important}' });
  const bare = await shoot();
  const faint = await page.evaluate(`(async () => {
    const read = async (shot) => {
      const image = new Image(); image.src = 'data:image/png;base64,' + shot; await image.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
      const c = canvas.getContext('2d', { willReadFrequently: true }); c.drawImage(image, 0, 0); return c;
    };
    const lum = (d, i) => [0, 1, 2].map((n) => d[i + n] / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, n) => s + v * [.2126, .7152, .0722][n], 0);
    const [seen, bare] = [await read('${seen}'), await read('${bare}')];
    return [...document.querySelectorAll('[data-mark]')].map((e) => {
      const b = e.getBoundingClientRect(), box = [b.left, b.top + scrollY, b.width, b.height].map(Math.round);
      const x = seen.getImageData(...box).data, y = bare.getImageData(...box).data; let count = 0;
      for (let i = 0; i < x.length; i += 4) { const p = lum(x, i), q = lum(y, i); if ((Math.max(p, q) + .05) / (Math.min(p, q) + .05) >= 3) count++; }
      return [e.dataset.mark, +(count / e.dataset.size).toFixed(2)];
    }).filter(([, v]) => v < 1.5);
  })()`);
  expect(faint).toEqual([]);
  await page.close();
});
