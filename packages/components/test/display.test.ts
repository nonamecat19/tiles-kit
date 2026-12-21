import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const LONG = 'Averyveryverylongwordthatdoesnotfitintoanarrowcolumnofthepage';

vi.setConfig({ testTimeout: 30000 });

describe.each(BROWSERS)('display components in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('every kind has a mark of its own shape', async () => {
    const page = await open(
      browser,
      ['', 'info', 'done', 'warning', 'error']
        .map((kind) => `<span data-tk="dot" data-kind="${kind}" data-scale="l"></span>`)
        .join(''),
    );
    const shots = [];
    for (const dot of await page.locator('[data-tk="dot"]').all()) shots.push((await dot.screenshot()).toString('hex'));
    expect(new Set(shots).size).toBe(5);
    await page.close();
  });

  test.concurrent('a dot inside a notice does not take the kind of the notice', async () => {
    const page = await open(
      browser,
      '<div data-tk="notice" data-kind="error"><span id="own" data-part="mark"></span><span data-tk="dot" id="plain"></span></div>',
    );
    const mask = (id: string) => page.evaluate(`getComputedStyle(${id}).maskImage`) as Promise<string>;
    expect(await mask('plain')).toMatch(/^none/);
    expect(await mask('own')).not.toMatch(/^none/);
    await page.close();
  });

  test.concurrent('chips keep their heights and the remove button is a large enough target', async () => {
    const chip = (scale: string) =>
      `<span data-tk="chip" data-scale="${scale}"><span data-part="label">React</span><button type="button" data-part="remove" aria-label="Remove React"><svg viewBox="0 0 24 24"><path d="M7 7l10 10"/></svg></button></span>`;
    for (const dir of ['ltr', 'rtl']) {
      const page = await open(browser, `<div dir="${dir}">${['s', 'm', 'l'].map(chip).join('')}</div>`);
      const boxes = (await page.evaluate(
        `[...document.querySelectorAll('[data-tk="chip"]')].map((el) => { const c = el.getBoundingClientRect(), b = el.lastElementChild.getBoundingClientRect(); return [c.height, b.width, b.height, Math.round(${dir === 'ltr' ? 'c.right - b.right' : 'b.left - c.left'})]; })`,
      )) as number[][];
      expect(boxes).toEqual([
        [28, 28, 28, 0],
        [36, 36, 36, 0],
        [44, 44, 44, 0],
      ]);
      await page.close();
    }
  });

  test.concurrent('a pressed chip and a focused chip differ from a resting one', async () => {
    const page = await open(
      browser,
      '<button data-tk="chip" aria-pressed="false" id="off">Off</button><button data-tk="chip" aria-pressed="true" id="on">On</button>',
    );
    const paint = (id: string) => page.evaluate(`getComputedStyle(${id}).backgroundColor`);
    expect(await paint('on')).not.toBe(await paint('off'));
    await page.keyboard.press('Tab');
    expect(await page.evaluate(`[document.activeElement.id, getComputedStyle(off).outlineWidth]`)).toEqual([
      'off',
      '3px',
    ]);
    await page.close();
  });

  test.concurrent('an image covers the initials of an avatar', async () => {
    const avatar = (id: string, src: string) =>
      `<span data-tk="avatar" id="${id}" style="display:grid" role="img" aria-label="Ann Lee"><span aria-hidden="true">AL</span>${src && `<img src="${src}" alt="">`}</span>`;
    const page = await open(browser, avatar('none', '') + avatar('good', PIXEL));
    await page.waitForFunction(`[...document.images].every((image) => image.complete)`);
    const shot = async (id: string) => (await page.locator(`#${id}`).screenshot()).toString('hex');
    expect(await shot('good')).not.toBe(await shot('none'));
    await page.close();
  });

  test.concurrent('dividers have the length of their place and the label stands between two lines', async () => {
    const page = await open(
      browser,
      '<div style="width:300px"><hr id="flat" data-tk="divider"><div id="named" data-tk="divider"><span>or</span></div></div><div style="display:flex;height:60px;gap:10px"><b>a</b><hr id="tall" data-tk="divider" aria-orientation="vertical"><b>b</b></div>',
    );
    const size = (id: string) =>
      page.evaluate(`(() => { const b = ${id}.getBoundingClientRect(); return [b.width, b.height]; })()`);
    expect(await size('flat')).toEqual([300, 1]);
    expect(await size('tall')).toEqual([1, 60]);
    expect(
      await page.evaluate(
        `(() => { const b = named.firstElementChild.getBoundingClientRect(), p = named.getBoundingClientRect(); return Math.abs(b.left - p.left - (p.right - b.right)) < 2 && b.left - p.left > 100; })()`,
      ),
    ).toBe(true);
    await page.close();
  });

  test.concurrent('a card that is a button or a link looks like a card and shows focus', async () => {
    const inside = '<span data-part="body">Body</span>';
    const page = await open(
      browser,
      `<div style="width:300px"><div data-tk="card" id="box">${inside}</div><a data-tk="card" id="link" href="#x">${inside}</a><button data-tk="card" id="press" aria-pressed="true">${inside}</button></div>`,
    );
    const looks = (await page.evaluate(
      `[box, link, press].map((el) => { const s = getComputedStyle(el), b = el.getBoundingClientRect(); return [b.width, Math.round(b.height), s.color, s.fontSize, s.textAlign, s.textDecorationLine].join(); })`,
    )) as string[];
    expect(new Set(looks).size).toBe(1);
    expect(await page.evaluate(`getComputedStyle(press).boxShadow !== getComputedStyle(link).boxShadow`)).toBe(true);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(`[document.activeElement.id, getComputedStyle(link).outlineWidth]`)).toEqual([
      'link',
      '3px',
    ]);
    await page.close();
  });

  test.concurrent('reduced motion stops the spinner and the skeletons', async () => {
    const html = '<span data-tk="spinner"></span><span data-tk="skeleton"></span>';
    const running = `document.getAnimations().filter((one) => one.playState === 'running').length`;
    for (const [reducedMotion, count] of [
      ['no-preference', 2],
      ['reduce', 0],
    ] as const) {
      const page = await open(browser, html, { reducedMotion });
      expect(await page.evaluate(running)).toBe(count);
      await page.close();
    }
  });

  test.concurrent('long words stay inside a narrow place', async () => {
    const page = await open(
      browser,
      `<div id="narrow" style="width:200px;display:grid;gap:8px;grid-template-columns:minmax(0,1fr)">
        <div><span data-tk="badge">${LONG}</span></div>
        <div><span data-tk="chip"><span data-part="label">${LONG}</span><button data-part="remove" aria-label="Remove">x</button></span></div>
        <div data-tk="card"><div data-tk="header"><div data-part="text"><h3 data-part="title">${LONG}</h3><p data-part="note">${LONG}</p></div><div data-part="actions"><button data-tk="button">Add</button></div></div><div data-part="body">${LONG}</div></div>
        <div data-tk="stat"><span data-part="caption">${LONG}</span><span data-part="value">1234567890123</span><span data-part="delta" data-trend="up">${LONG}</span><span data-part="icon"><svg viewBox="0 0 24 24"></svg></span></div>
        <div data-tk="notice"><span data-part="mark"></span><div data-part="content"><p data-part="title">${LONG}</p></div></div>
        <div data-tk="empty"><p data-part="title">${LONG}</p></div>
        <div data-tk="divider"><span>${LONG}</span></div>
        <span data-tk="spinner"><span data-part="label">${LONG}</span></span></div>`,
    );
    expect(
      await page.evaluate(
        `[...narrow.querySelectorAll('*')].filter((el) => el.getBoundingClientRect().right > narrow.getBoundingClientRect().right + 1).map((el) => el.outerHTML.slice(0, 80))`,
      ),
    ).toEqual([]);
    await page.close();
  });

  test.skipIf(name === 'webkit')('forced colors keep the marks, the outlines and the states', async () => {
    const page = await open(
      browser,
      '<span data-tk="badge" id="badge"><span data-part="mark" id="mark"></span>A</span><button data-tk="chip" aria-pressed="true" id="on">On</button><button data-tk="chip" aria-pressed="false" id="off">Off</button><div data-tk="card" id="card"></div><span data-tk="skeleton" id="bone"></span>',
    );
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await page.evaluate(`matchMedia('(forced-colors: active)').matches`)).toBe(true);
    expect(await page.evaluate(`[badge, card, bone, off].map((el) => getComputedStyle(el).borderTopStyle)`)).toEqual([
      'solid',
      'solid',
      'solid',
      'solid',
    ]);
    expect(
      await page.evaluate(
        `[getComputedStyle(mark).backgroundColor !== getComputedStyle(badge).backgroundColor, getComputedStyle(on).backgroundColor !== getComputedStyle(off).backgroundColor]`,
      ),
    ).toEqual([true, true]);
    await page.close();
  });
});
