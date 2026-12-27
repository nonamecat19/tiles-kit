import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch, open, stopClock } from './browser.helpers';

const HTML = `<div id="t" data-tk="tabs"><nav data-part="list" aria-label="Wall"><a data-part="tab" href="#size">Size</a><a data-part="tab" href="#color">Color</a><a data-part="tab" href="#off" aria-disabled="true">Off</a><a data-part="tab" href="#share">Share</a></nav>
<section data-part="panel" id="size"><h3 data-part="title">Size</h3><p>Four columns</p></section><section data-part="panel" id="color"><h3 data-part="title">Color</h3><button data-tk="button">Pick</button></section><section data-part="panel" id="off"><h3 data-part="title">Off</h3></section><section data-part="panel" id="share"><h3 data-part="title">Share</h3><p>Link</p></section></div>`;
const LONG = `<div id="t" data-tk="tabs" style="width:260px"><div data-part="list" aria-label="Rooms">${Array.from({ length: 12 }, (_, i) => `<button data-part="tab">Room ${i + 1}</button>`).join('')}</div>${Array.from({ length: 12 }, (_, i) => `<div data-part="panel">Panel ${i + 1}</div>`).join('')}</div>`;
const start = (page: Page, options = '{}') =>
  page.evaluate(
    `window.t = document.getElementById('t'); window.before = t.outerHTML; window.seen = []; t.addEventListener('tk-change', (e) => seen.push(e.detail.from + '>' + e.detail.id)); window.api = UI.tabs(t, ${options})`,
  );
const now = `[api.selected, document.activeElement.textContent, [...t.querySelectorAll('[data-part=panel]')].filter((p) => !p.hidden).map((p) => p.id).join()]`;
const settled = (page: Page) =>
  page.waitForFunction(
    `(() => { const m = t.querySelector('[data-part=marker]').getBoundingClientRect(), s = t.querySelector('[aria-selected=true]').getBoundingClientRect(); return Math.abs(m.left - s.left) < .6 && Math.abs(m.width - s.width) < .6 && Math.abs(m.top - s.top) < .6 && Math.abs(m.height - s.height) < .6; })()`,
  );

describe.each(BROWSERS)('tabs in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent(
    'without the script every panel is readable, with it one is, destroy restores the markup',
    async () => {
      const page = await open(browser, HTML);
      const heights = `[...document.querySelectorAll('[data-part=panel]')].filter((p) => p.offsetHeight > 0).length`;
      expect(await page.evaluate(heights)).toBe(4);
      await start(page);
      expect(await page.evaluate(heights)).toBe(1);
      expect(await page.evaluate(`UI.tabs(t) === api`)).toBe(true);
      expect(
        await page.evaluate(
          `[t.querySelector('nav').getAttribute('role'), t.querySelector('a').getAttribute('aria-controls'), document.getElementById('size').tabIndex, document.getElementById(document.getElementById('size').getAttribute('aria-labelledby')).textContent]`,
        ),
      ).toEqual(['tablist', 'size', 0, 'Size']);
      await page.evaluate(`api.select('color')`);
      expect(await page.evaluate(`document.getElementById('color').hasAttribute('tabindex')`)).toBe(false);
      await page.evaluate(`api.destroy()`);
      expect(await page.evaluate(`t.outerHTML === before`)).toBe(true);
      await page.close();
    },
  );

  test.concurrent('arrows, Home and End move, wrap and skip the disabled tab', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.keyboard.press('Tab');
    const walk: [string, string][] = [
      ['ArrowRight', 'color'],
      ['ArrowRight', 'share'],
      ['ArrowRight', 'size'],
      ['ArrowLeft', 'share'],
      ['Home', 'size'],
      ['End', 'share'],
    ];
    for (const [key, id] of walk) {
      await page.keyboard.press(key);
      expect(await page.evaluate(now)).toEqual([id, id[0]!.toUpperCase() + id.slice(1), id]);
    }
    await settled(page);
    await page.locator('a', { hasText: 'Off' }).click({ force: true });
    expect(await page.evaluate('api.selected')).toBe('share');
    expect(await page.evaluate('location.hash')).toBe('');
    await page.close();
  });

  test.concurrent('manual activation waits for Enter or Space, leaving brings the tab stop back', async () => {
    const page = await open(browser, HTML);
    await start(page, '{manual:true}');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    expect(await page.evaluate(now)).toEqual(['size', 'Color', 'size']);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(`[document.activeElement.id, t.querySelector('a[tabindex="0"]').textContent]`)).toEqual([
      'size',
      'Size',
    ]);
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    expect(await page.evaluate('api.selected')).toBe('color');
    await page.close();
  });

  test.concurrent('the event can stop the change, select() is silent', async () => {
    const page = await open(browser, HTML);
    await start(page, `{onChange: ({ id, from }) => seen.push('on ' + from + '>' + id)}`);
    await page.locator('a', { hasText: 'Color' }).click();
    await page.evaluate(`t.addEventListener('tk-change', (e) => e.preventDefault())`);
    await page.locator('a', { hasText: 'Share' }).click();
    expect(await page.evaluate('[api.selected, seen]')).toEqual([
      'color',
      ['size>color', 'on size>color', 'color>share'],
    ]);
    await page.evaluate(`api.select('share')`);
    expect(await page.evaluate('[api.selected, seen.length]')).toEqual(['share', 3]);
    await page.close();
  });

  test.concurrent('the marker keeps its corners while it moves and its leading edge runs ahead', async () => {
    const page = await open(browser, HTML);
    const pass = await stopClock(page);
    await start(page);
    await page.evaluate(
      `(() => { const m = t.querySelector('[data-part=marker]'); window.out = []; api.select('share'); const look = () => { out.push([m.offsetLeft, m.offsetLeft + m.offsetWidth, getComputedStyle(m).transform, getComputedStyle(m, '::before').borderTopLeftRadius]); requestAnimationFrame(look); }; look(); })()`,
    );
    await pass(1000);
    const frames = (await page.evaluate('out')) as [number, number, string, string][];
    const widths = frames.map(([l, r]) => r - l);
    expect(Math.max(...widths)).toBeGreaterThan(Math.max(widths[0]!, widths.at(-1)!) + 20);
    expect(new Set(frames.map(([, , t, r]) => t + r)).size).toBe(1);
    await page.close();
  });

  test.concurrent('a long list scrolls and shows the active tab, the page stays still', async () => {
    const page = await open(browser, `${LONG}<div style="height:2000px"></div>`, { reducedMotion: 'reduce' });
    await start(page);
    await page.locator('button').first().focus();
    await page.keyboard.press('End');
    const seen = (await page.evaluate(
      `(() => { const l = t.firstElementChild.getBoundingClientRect(), s = t.querySelector('[aria-selected=true]').getBoundingClientRect(); return [s.left >= l.left, s.right <= l.right + 1, scrollY, document.documentElement.scrollWidth <= innerWidth]; })()`,
    )) as unknown[];
    expect(seen).toEqual([true, true, 0, true]);
    await settled(page);
    await page.close();
  });

  test.concurrent('vertical tabs use the other arrows, right to left swaps them', async () => {
    const page = await open(browser, HTML.replace('data-tk="tabs"', 'data-tk="tabs" data-vertical'));
    await start(page);
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    expect(await page.evaluate('api.selected')).toBe('size');
    await page.keyboard.press('ArrowDown');
    expect(await page.evaluate(`[api.selected, t.querySelector('nav').getAttribute('aria-orientation')]`)).toEqual([
      'color',
      'vertical',
    ]);
    await settled(page);
    await page.close();
    const other = await open(browser, `<div dir="rtl">${HTML}</div>`);
    await start(other);
    await other.keyboard.press('Tab');
    await other.keyboard.press('ArrowLeft');
    expect(await other.evaluate('api.selected')).toBe('color');
    await settled(other);
    await other.close();
  });

  test.concurrent('tabs turned on before they are on the page get their marker later', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(
      `window.t = document.getElementById('t'); const at = t.parentNode; t.remove(); window.api = UI.tabs(t); setTimeout(() => at.append(t), 50)`,
    );
    await page.waitForFunction(`t.isConnected && t.querySelector('[data-part=marker]').offsetWidth > 20`);
    await settled(page);
    await page.close();
  });

  test.concurrent('a fault is named, options change on a live element, a wrong id throws', async () => {
    const page = await open(browser, HTML);
    const fails = (html: string) =>
      page.evaluate(
        `(() => { const box = document.createElement('div'); box.innerHTML = ${JSON.stringify(html)}; const before = box.innerHTML; try { UI.tabs(box.firstChild); return 'made'; } catch (e) { return [e.message, box.innerHTML === before]; } })()`,
      );
    expect(await fails(`<div id="settings"></div>`)).toEqual([
      'tiles-kit: tabs() on <div id="settings">: needs a child with data-part="list"',
      true,
    ]);
    expect(await fails(`<div data-tk="tabs"><div data-part="list"></div></div>`)).toEqual([
      'tiles-kit: tabs() on <div data-tk="tabs">: the list has no element with data-part="tab"',
      true,
    ]);
    expect(
      await fails(`<div id="settings"><nav data-part="list"><a data-part="tab" href="#share">Share</a></nav></div>`),
    ).toEqual([
      'tiles-kit: tabs() on <div id="settings">: tab "Share" points to "share", but there is no panel with that id',
      true,
    ]);
    expect(
      await fails(`<div id="settings"><div data-part="list"><button data-part="tab">One</button></div></div>`),
    ).toEqual(['tiles-kit: tabs() on <div id="settings">: tab "One" has no panel', true]);
    await start(page);
    expect(await page.evaluate(`(() => { try { api.select('nope'); } catch (e) { return e.message; } })()`)).toBe(
      'tiles-kit: tabs() on <div id="t">: there is no panel with the id "nope"',
    );
    await page.evaluate(`UI.tabs(t, { manual: true })`);
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    expect(await page.evaluate('api.selected')).toBe('size');
    await page.evaluate(`api.set({ manual: undefined })`);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    expect(await page.evaluate('api.selected')).toBe('color');
    await page.close();
  });

  test.concurrent('a link to a panel opens it', async () => {
    const page = await open(browser, `<a id="go" href="#share">Go</a>${HTML}`);
    await start(page);
    await page.locator('#go').click();
    await page.waitForFunction(`api.selected === 'share'`);
    await page.close();
  });
});
