import { afterAll, beforeAll, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { PRESETS, launch, lowContrast } from './browser.helpers';

const button = (attributes: string, name: string) =>
  `<button data-tk="button" ${attributes}><span data-text="${name}">Save</span></button>`;
const controls = (where: string) =>
  [
    button('', `${where} solid`),
    button('data-look="hot"', `${where} hot`),
    button('data-look="soft"', `${where} soft`),
    button('data-look="line"', `${where} line`),
    button('data-look="line" aria-pressed="true"', `${where} pressed`),
    `<div data-tk="field"><label><span data-text="${where} label">Name</span></label><span data-part="box"><input data-tk="input"><span data-text="${where} field" style="position:absolute;left:12px">Ann</span></span><p data-part="hint"><span data-text="${where} hint">Hint</span></p></div>`,
  ].join('');
const HTML = `<style>[data-tk=button]{margin:0 12px 24px 0}[data-part=box]{position:relative}.tile{position:relative;width:420px;min-height:300px;border-radius:20px;background:var(--tk-body);color:var(--tk-ink);padding:22px;margin:10px 0}</style>
  ${['a', 'b', 'c', 'd'].map((t) => button(`data-tone="${t}"`, `button ${t}`)).join('')}${controls('page')}
  ${['a', 'b', 'c', 'd'].map((t) => `<div class="tile" data-tk="surface" data-tone="${t}">${controls(`tile ${t}`)}<br><br>${['a', 'b', 'c', 'd'].map((n) => button(`data-tone="${n}"`, `button ${n} in tile ${t}`)).join('')}</div>`).join('')}`;

let browser: Browser;
beforeAll(async () => {
  browser = await launch('chromium');
}, 60000);
afterAll(() => browser.close());

test.concurrent.each(PRESETS)('%s %s reads at 4.5:1', async (theme, mode) => {
  const low = await lowContrast(browser, HTML, theme, mode);
  expect(low.map(([n, v]) => `${n}: ${v}`)).toEqual([]);
});
