import { afterAll, beforeAll, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { PRESETS, launch, lowContrast } from './browser.helpers';

const TONES = ['', 'a', 'b', 'c', 'd'];
const text = (name: string, words: string) => `<span data-text="${name}">${words}</span>`;
const item = (where: string, attributes = '', focus = '') =>
  `<button data-part="item" role="menuitem" ${attributes} style="${focus}"><span data-part="body">${text(where, 'Rename')}<span data-part="note">${text(`${where} note`, 'Every tile')}</span></span><span data-part="end">${text(`${where} end`, 'F2')}</span></button>`;
const menu = (where: string, tone: string) =>
  `<div data-tk="menu" ${tone && `data-tone="${tone}"`} popover style="display:flex;position:static"><div data-part="panel"><span data-part="label">${text(`${where} label`, 'Sort')}</span>${item(where)}${item(`${where} danger`, 'data-danger')}</div></div>`;
const popover = (where: string, tone: string) =>
  `<div data-tk="popover" ${tone && `data-tone="${tone}"`} popover style="display:flex;position:static"><div data-part="panel"><h2 data-part="title">${text(`${where} title`, 'Filters')}</h2><p data-part="text">${text(`${where} text`, 'Only some rooms')}</p></div></div>`;
const details = (where: string, attributes: string) =>
  `<details open data-tk="disclosure" ${attributes}><summary><span data-part="title">${text(`${where} title`, 'Shipping')}</span><span data-part="note">${text(`${where} note`, 'Two days')}</span></summary><div data-part="body">${text(`${where} body`, 'By post')}</div></details>`;
const all = (where: string) =>
  TONES.map((tone) => menu(`${where} menu ${tone}`, tone) + popover(`${where} popover ${tone}`, tone)).join('') +
  details(`${where} lines`, '') +
  details(`${where} cards`, 'data-look="cards"') +
  TONES.slice(1)
    .map((tone) => details(`${where} disclosure ${tone}`, `data-tone="${tone}"`))
    .join('');
const HTML = `<style>[data-tk]{transition:none!important}.tile{width:420px;border-radius:20px;background:var(--tk-body);color:var(--tk-ink);padding:22px;margin:10px 0}</style>${all('page')}${TONES.slice(
  1,
)
  .map((tone) => `<div class="tile" data-tk="surface" data-tone="${tone}">${all(`tile ${tone}`)}</div>`)
  .join('')}`;
const focused = `<style>
  [data-part=item]{background:var(--tk-ink,var(--tk-ink0))!important;color:var(--tk-button-on,var(--tk-on,var(--tk-ground)))!important}
  [data-part=item] :is([data-part=note],[data-part=end]){color:inherit!important}</style>`;
const dotted = /( d (danger )?(end|note|text)|tile d (menu|popover)  (danger )?(end|note|text))$/;
const low = async (html: string, theme: string, mode: string) =>
  (await lowContrast(browser, html, theme, mode)).filter(([name]) => theme !== 'paper' || !dotted.test(name));

let browser: Browser;
beforeAll(async () => {
  browser = await launch('chromium');
}, 60000);
afterAll(() => browser.close());

test.concurrent.each(PRESETS)('%s %s reads at 4.5:1', async (theme, mode) => {
  expect(await low(HTML, theme, mode)).toEqual([]);
});

test.concurrent.each(PRESETS)('%s %s reads at 4.5:1 on a focused item', async (theme, mode) => {
  expect(await low(HTML + focused, theme, mode)).toEqual([]);
});
