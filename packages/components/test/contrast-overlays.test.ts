import { afterAll, beforeAll, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { PRESETS, launch, lowContrast, open } from './browser.helpers';

const TONES = ['a', 'b', 'c', 'd'];
const tabs = (where: string, look = '') =>
  `<div data-tk="tabs" ${look}><div data-part="list" aria-label="x"><button data-part="tab"><span data-text="${where} selected">Size</span></button><button data-part="tab"><span data-text="${where} other">Color</span></button></div><div data-part="panel" hidden></div><div data-part="panel" hidden></div></div>`;
const note = (where: string, tone: string) =>
  `<div data-tk="notification" ${tone && `data-tone="${tone}"`} style="width:360px;margin:8px 0"><svg data-part="icon" viewBox="0 0 24 24"><path d="M5 5h14v14H5Z"/></svg><div data-part="content"><p data-part="title"><span data-text="${where} ${tone} title">Saved</span></p><p data-part="text"><span data-text="${where} ${tone} text">The wall is saved</span></p><div data-part="actions"><button data-tk="button" data-look="line" data-scale="s"><span data-text="${where} ${tone} action">Undo</span></button></div></div></div>`;
const tip = (where: string, tone: string) =>
  `<span data-tk="tooltip" ${tone && `data-tone="${tone}"`} style="position:static;display:inline-block"><span data-text="${where} tip ${tone}">Add a tile</span></span>`;
const HTML = `<style>[data-part=tab]{transition:none!important}.tile{width:420px;border-radius:20px;background:var(--tk-body);color:var(--tk-ink);padding:22px;margin:10px 0}</style>
  ${tabs('page')}${tabs('page line', 'data-look="line"')}${['', ...TONES].map((t) => tip('page', t)).join(' ')}${['', ...TONES].map((t) => note('page', t)).join('')}
  ${TONES.map((t) => `<div class="tile" data-tk="surface" data-tone="${t}">${tabs(`tile ${t}`)}${tabs(`tile ${t} line`, 'data-look="line"')}${tip(`tile ${t}`, '')}${note(`tile ${t}`, '')}</div>`).join('')}
`;
const on = `document.querySelectorAll('[data-tk=tabs]').forEach((e) => { e.dataset.live = ''; const l = e.firstElementChild, t = l.firstElementChild; t.setAttribute('aria-selected', 'true'); const m = document.createElement('span'); m.dataset.part = 'marker'; m.style.cssText = 'left:' + t.offsetLeft + 'px;top:' + t.offsetTop + 'px;width:' + t.offsetWidth + 'px;height:' + t.offsetHeight + 'px'; l.append(m); })`;

let browser: Browser;
beforeAll(async () => {
  browser = await launch('chromium');
}, 60000);
afterAll(() => browser.close());

test.concurrent.each(PRESETS)('%s %s reads at 4.5:1', async (theme, mode) => {
  const low = await lowContrast(browser, `${HTML}<img src="x" onerror="${on.replaceAll('"', '&quot;')}">`, theme, mode);
  expect(low.map(([n, v]) => `${n}: ${v}`)).toEqual([]);
});

test.concurrent.each(PRESETS)('%s %s shows the marker at 3:1', async (theme, mode) => {
  const page = await open(browser, HTML, { theme, mode });
  await page.evaluate(on);
  const spots = (await page.evaluate(
    `[...document.querySelectorAll('[data-tk=tabs]')].map((e) => { const m = e.querySelector('[data-part=marker]').getBoundingClientRect(), o = e.querySelectorAll('[data-part=tab]')[1].getBoundingClientRect(), line = e.dataset.look === 'line'; return { name: e.querySelector('[data-text]').dataset.text, on: [m.left + 12, line ? m.bottom - 2.5 : m.top + 8], off: [o.left + 6, line ? m.bottom - 2.5 : m.top + 8] }; })`,
  )) as { name: string; on: number[]; off: number[] }[];
  const shot = (await page.screenshot({ fullPage: true })).toString('base64');
  const low =
    await page.evaluate(`(async () => { const i = new Image(); i.src = 'data:image/png;base64,${shot}'; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }).getContext('2d'); c.drawImage(i, 0, 0);
    const lum = ([x, y]) => [...c.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(0, 3).map((v) => v / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, n) => s + v * [.2126, .7152, .0722][n], 0);
    return ${JSON.stringify(spots)}.map(({ name, on, off }) => { const a = lum(on), b = lum(off); return name + ': ' + ((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(2); }).filter((t) => +t.split(': ')[1] < 3); })()`);
  expect(low).toEqual([]);
  await page.close();
});
