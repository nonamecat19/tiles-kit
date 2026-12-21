import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { PRESETS, launch, lowContrast } from './browser.helpers';

const TONES = ['a', 'b', 'c', 'd'];
const text = (name: string, words = 'Text') => `<span data-text="${name}">${words}</span>`;
const parts = (at: string) =>
  [
    ...['', 'hot', 'soft', 'line', 'plain'].map(
      (look) => `<span data-tk="badge"${look && ` data-look="${look}"`}>${text(`${at} badge ${look}`)}</span>`,
    ),
    ...TONES.map((tone) => `<span data-tk="badge" data-tone="${tone}">${text(`${at} badge ${tone}`)}</span>`),
    `<span data-tk="chip">${text(`${at} chip`)}</span>`,
    `<button data-tk="chip" aria-pressed="true">${text(`${at} pressed chip`)}</button>`,
    ...TONES.map(
      (tone) =>
        `<button data-tk="chip" data-tone="${tone}" aria-pressed="true">${text(`${at} pressed chip ${tone}`)}</button>`,
    ),
    `<span data-tk="avatar">${text(`${at} avatar`, 'AL')}</span>`,
    ...TONES.map((tone) => `<span data-tk="avatar" data-tone="${tone}">${text(`${at} avatar ${tone}`, 'AL')}</span>`),
    ...TONES.map(
      (tone) =>
        `<span data-tk="avatar" data-scale="s" data-tone="${tone}">${text(`${at} small avatar ${tone}`, 'AL')}</span>`,
    ),
    `<kbd data-tk="kbd">${text(`${at} kbd`, 'K')}</kbd>`,
    `<div data-tk="divider">${text(`${at} divider`)}</div>`,
    `<div data-tk="stat"><span data-part="caption">${text(`${at} caption`)}</span><span data-part="value">${text(`${at} value`, '12')}</span><span data-part="delta" data-trend="up">${text(`${at} delta`)}</span></div>`,
    `<div data-tk="header"><div data-part="text"><h2 data-part="title">${text(`${at} title`)}</h2><p data-part="note">${text(`${at} note`)}</p></div></div>`,
    `<div data-tk="notice" data-kind="error"><span data-part="mark"></span><div data-part="content"><p data-part="title">${text(`${at} notice title`)}</p><div data-part="text">${text(`${at} notice text`)}</div></div></div>`,
    `<div data-tk="empty"><p data-part="title">${text(`${at} empty title`)}</p><div data-part="text">${text(`${at} empty text`)}</div></div>`,
    `<span data-tk="spinner"><span data-part="label">${text(`${at} spinner`)}</span></span>`,
  ].join(' ');
const card = (at: string, attributes = '') =>
  `<div data-tk="card" ${attributes}><div data-tk="header" data-scale="s"><div data-part="text"><h3 data-part="title">${text(`${at} card title`)}</h3><p data-part="note">${text(`${at} card note`)}</p></div></div><div data-part="body">${text(`${at} card body`)}</div><div data-part="footer">${text(`${at} card footer`)}</div></div>`;
const HTML = `<style>.tile{position:relative;width:420px;border-radius:20px;background:var(--tk-body);color:var(--tk-ink);padding:22px;margin:10px 0}[data-tk=card]{width:300px;margin:10px 0}[data-tk=stat]{margin:10px 0}</style>
  ${parts('page')}${card('page')}${card('page line', 'data-look="line"')}${TONES.map((tone) => card(`tone ${tone}`, `data-tone="${tone}"`)).join('')}
  ${TONES.map((tone) => `<div class="tile" data-tk="surface" data-tone="${tone}">${parts(`tile ${tone}`)}${card(`tile ${tone}`)}</div>`).join('')}`;

vi.setConfig({ testTimeout: 60000 });
let browser: Browser;
beforeAll(async () => {
  browser = await launch('chromium');
}, 60000);
afterAll(() => browser.close());

test.concurrent.each(PRESETS)('%s %s reads at 4.5:1', async (theme, mode) => {
  const low = await lowContrast(browser, HTML, theme, mode);
  expect(low.map(([name, value]) => `${name}: ${value}`)).toEqual([]);
});
