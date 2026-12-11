import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, demo, geometry, launch, open, rest } from './browser.helpers';

const FIVE = `<main data-wall>${['a', 'b', 'c', 'd', 'e']
  .map(
    (id) =>
      `<div data-tile="${id}" data-size="2x1" data-label="Tile ${id}"><button data-in type="button">${id}</button></div>`,
  )
  .join('')}</main>`;
const order = (page: Page) =>
  page.evaluate(`[...el.querySelectorAll(':scope > [data-tile]')].map((t) => t.dataset.tile).join('')`);
const cellOf = (page: Page, id: string) =>
  page.evaluate(`(() => { const i = wall.info().items['${id}']; return [i.x, i.y, i.w, i.h]; })()`);
const middle = async (page: Page, id: string) => {
  const box = (await page.locator(`[data-tile="${id}"]`).boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
};

describe.each(BROWSERS)('%s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent.each([390, 768, 1280, 1920])(
    'demo wall lands where the prototype puts it at %i px',
    async (width) => {
      const css = ':root{--tk-gap:10px;--tk-r:30px;--tk-corner:round;--tk-ring:2}';
      const [next, old] = await Promise.all([open(browser, { width, css }), open(browser, { width, css, old: true })]);
      const [a, b] = await Promise.all([geometry(next), geometry(old)]);
      expect(Object.keys(a).sort()).toEqual(Object.keys(b).sort());
      for (const id of Object.keys(a)) {
        for (let i = 0; i < 4; i++)
          expect(Math.abs((a[id]![i] as number) - (b[id]![i] as number)), `${id} ${i}`).toBeLessThan(0.02);
        expect(a[id]![4]).toBe(b[id]![4]);
      }
      const overflow = 'document.documentElement.scrollWidth - document.documentElement.clientWidth';
      expect(await next.evaluate(overflow)).toBeLessThanOrEqual((await old.evaluate(overflow)) as number);
      await Promise.all([next.close(), old.close()]);
    },
  );

  test.concurrent('settings follow set, attribute, variable, default', async () => {
    const page = await open(browser, { html: FIVE, css: ':root{--tk-gap:calc(1rem + 4px);--tk-r:1em;--tk-stagger:3}' });
    const gap = () => page.evaluate('[wall.info().gap, wall.info().r]');
    expect(await gap()).toEqual([20, 16]);
    await page.evaluate(`el.dataset.gap = '8'`);
    await page.waitForFunction('wall.info().gap === 8');
    await page.evaluate('wall.set({ gap: 3 })');
    expect(await gap()).toEqual([3, 16]);
    await page.evaluate('wall.set({ gap: undefined })');
    expect(await gap()).toEqual([8, 16]);
    await page.evaluate(`delete el.dataset.gap`);
    await page.waitForFunction('wall.info().gap === 20');
    await page.close();
  });

  test.concurrent('markup changes are noticed, areas included', async () => {
    const page = await open(browser, { html: FIVE.replaceAll('data-tile="', 'data-area="x" data-tile="') });
    await page.evaluate(`el.insertAdjacentHTML('beforeend', '<div data-tile="f" data-size="3x2"></div>')`);
    await page.waitForFunction(`wall.info().items.f?.w === 3`);
    await page.evaluate(`el.querySelector('[data-tile="f"]').remove()`);
    await page.waitForFunction(`!wall.info().items.f`);
    await page.evaluate(
      `(() => { const n = { a: 'a', b: 'b', c: 'c', d: 'd', e: 'e' }; for (const t of el.children) t.dataset.area = n[t.dataset.tile]; el.dataset.layout = 'areas'; el.dataset.areas = '4:aabb|ccde'; })()`,
    );
    await page.waitForFunction(`wall.info().rows === 2`);
    expect(await cellOf(page, 'c')).toEqual([0, 1, 2, 1]);
    await page.evaluate(`el.dataset.areas = '4:aabb|decc'`);
    await page.waitForFunction(`wall.info().items.c.x === 2`);
    await page.close();
  });

  test.concurrent('impossible areas raise tk-error and keep the last layout', async () => {
    const page = await open(browser, { html: FIVE });
    const got = await page.evaluate(`(() => {
      let message = null;
      el.addEventListener('tk-error', (e) => { message = e.detail.error.message; e.preventDefault(); });
      for (const t of el.children) t.dataset.area = t.dataset.tile;
      wall.set({ layout: 'areas', areas: { 4: ['abaa'] } });
      return [message, wall.info().rows > 0];
    })()`);
    expect(got).toEqual([expect.any(String), true]);
    await page.close();
  });

  test.concurrent('arrows move and resize, DOM order and focus follow, moves are announced', async () => {
    const page = await open(browser, { html: FIVE });
    await page.evaluate(
      `window.orders = []; el.addEventListener('tk-order', (e) => orders.push(e.detail.order.join(''))); wall.edit(true); el.querySelector('[data-tile="b"]').focus()`,
    );
    await page.keyboard.press('ArrowRight');
    expect(await order(page)).toBe('acbde');
    expect(await page.evaluate('document.activeElement.dataset.tile')).toBe('b');
    expect(await page.evaluate(`document.querySelector('[aria-live]').textContent`)).toBe('Tile b: position 3 of 5');
    await page.keyboard.press('Shift+ArrowDown');
    expect(((await cellOf(page, 'b')) as number[]).slice(2)).toEqual([2, 2]);
    expect(await page.evaluate(`document.querySelector('[aria-live]').textContent`)).toBe('Tile b: 2 by 2 cells');
    expect(await page.evaluate('orders')).toEqual(['acbde']);
    expect(await page.evaluate(`el.querySelector('[data-tile="b"]').getAttribute('aria-label')`)).toBe('Tile b');
    await page.evaluate('wall.edit(false)');
    expect(
      await page.evaluate(`document.querySelectorAll('[aria-live],[data-grip],[tabindex],[aria-describedby]').length`),
    ).toBe(0);
    await page.close();
  });

  test.concurrent('a prevented tk-order leaves the nodes to the framework', async () => {
    const page = await open(browser, { html: FIVE });
    await page.evaluate(
      `el.addEventListener('tk-order', (e) => { e.preventDefault(); window.wanted = e.detail.order; }); wall.edit(true); el.querySelector('[data-tile="a"]').focus()`,
    );
    await page.keyboard.press('ArrowRight');
    expect(await order(page)).toBe('abcde');
    expect(await page.evaluate(`wall.info().order.join('')`)).toBe('bacde');
    await page.evaluate(`for (const id of wanted) el.append(el.querySelector('[data-tile="' + id + '"]'))`);
    await page.waitForFunction(`wall.info().order.join('') === 'bacde'`);
    expect(await cellOf(page, 'b')).toEqual([0, 0, 2, 1]);
    await page.close();
  });

  test.concurrent('dragging reorders, a small shake does not, clicks are held back while editing', async () => {
    const page = await open(browser, { html: FIVE });
    await page.evaluate(
      `window.clicks = 0; for (const b of el.querySelectorAll('button')) b.addEventListener('click', () => clicks++); wall.edit(true)`,
    );
    const [ax, ay] = await middle(page, 'a');
    await page.mouse.click(ax, ay);
    expect(await page.evaluate('clicks')).toBe(0);
    await page.mouse.move(ax, ay);
    await page.mouse.down();
    await page.mouse.move(ax + 2, ay);
    expect(await page.evaluate(`el.hasPointerCapture ? wall.info().order.join('') : ''`)).toBe('abcde');
    const [cx, cy] = await middle(page, 'c');
    await page.mouse.move(cx, cy, { steps: 4 });
    expect(await page.evaluate(`el.dataset.drag`)).toBe('move');
    expect(await order(page)).toBe('abcde');
    await page.mouse.up();
    await rest(page);
    const after = (await order(page)) as string;
    expect(after.indexOf('a')).toBeGreaterThan(0);
    expect(after).toBe(await page.evaluate(`wall.info().order.join('')`));
    expect(await page.evaluate(`el.hasAttribute('data-drag')`)).toBe(false);
    await page.close();
  });

  test.concurrent('the grip resizes', async () => {
    const page = await open(browser, { html: FIVE });
    await page.evaluate(`wall.edit(true)`);
    const box = (await page.locator('[data-grip]').boundingBox())!;
    const cell = (await page.evaluate('wall.info().cell')) as number;
    await page.mouse.move(box.x + 18, box.y + 18);
    await page.mouse.down();
    await page.mouse.move(box.x + 18 + cell, box.y + 18 + cell, { steps: 5 });
    await page.mouse.up();
    expect(await cellOf(page, 'a')).toEqual([0, 0, 3, 2]);
    await page.close();
  });

  test.concurrent('focus expands a tile, Escape collapses it and focus returns', async () => {
    const page = await open(browser, { html: FIVE });
    await page.evaluate(`el.querySelector('[data-tile="b"] button').focus(); wall.focus('c')`);
    await rest(page);
    expect(
      await page.evaluate(
        `[document.activeElement.dataset.tile, el.querySelector('[data-tile="c"]').getBoundingClientRect().width === el.clientWidth]`,
      ),
    ).toEqual(['c', true]);
    await page.waitForFunction(`getComputedStyle(el.querySelector('[data-tile="a"]')).visibility === 'hidden'`);
    await page.keyboard.press('Escape');
    expect(await page.evaluate(`[wall.focused, document.activeElement.textContent]`)).toEqual([null, 'b']);
    await page.close();
  });

  test.concurrent('save and load round-trip through JSON', async () => {
    const page = await open(browser, { html: FIVE });
    const saved = await page.evaluate(
      `(() => { wall.load({ order: ['e', 'd', 'c', 'b', 'a'], sizes: { a: [3, 2] } }); const s = JSON.stringify(wall.save()); wall.load(null); if (wall.info().order.join('') !== 'abcde' || wall.info().items.a.w !== 2) return 'not reset'; wall.load(JSON.parse(s)); return s === JSON.stringify(wall.save()); })()`,
    );
    expect(saved).toBe(true);
    expect(await order(page)).toBe('edcba');
    expect(((await cellOf(page, 'a')) as number[]).slice(2)).toEqual([3, 2]);
    await page.close();
  });

  test.concurrent('destroy leaves the markup as it was', async () => {
    const page = await open(browser, {
      start: `window.el = document.querySelector('[data-wall]'); for (const e of document.querySelectorAll('[style]')) e.style.cssText = e.style.cssText; window.before = document.body.innerHTML; window.wall = TilesKit.wall(el); window.stage = TilesKit.scene(root)`,
    });
    await page.mouse.move(400, 300);
    await page.mouse.move(420, 320);
    await page.evaluate(`wall.edit(true); wall.focus('sky')`);
    await rest(page);
    await page.evaluate(`wall.destroy(); stage.destroy()`);
    expect(
      await page.evaluate(
        `document.body.innerHTML.replaceAll('><', '>\\n<').split('\\n').filter((line, i) => line !== before.replaceAll('><', '>\\n<').split('\\n')[i]).slice(0, 4)`,
      ),
    ).toEqual([]);
    await page.close();
  });

  test.concurrent('a destroyed wall ignores further calls', async () => {
    const page = await open(browser, { html: FIVE });
    await page.evaluate(
      `(() => { wall.destroy(); window.before = document.body.innerHTML; wall.edit(true); wall.focus('a'); wall.set({ gap: 1 }); wall.load({ order: ['b', 'a'] }); })()`,
    );
    expect(await page.evaluate('document.body.innerHTML === before')).toBe(true);
    await page.close();
  });

  test.concurrent('a wall made before it is attached follows its theme later', async () => {
    const page = await open(browser, {
      html: FIVE,
      css: '[data-theme="t"]{--tk-gap:7px}[data-theme="u"]{--tk-gap:19px}',
      start: `window.el = document.querySelector('[data-wall]'); el.remove(); window.wall = TilesKit.wall(el); root.append(el)`,
    });
    await page.waitForFunction('wall.info()?.gap === 7');
    await page.evaluate(`root.dataset.theme = 'u'`);
    await page.waitForFunction('wall.info().gap === 19');
    await page.close();
  });

  test.concurrent('resting tiles are not repainted and the loop stops', async () => {
    const page = await open(browser, {
      html: FIVE,
      start: `
      window.el = document.querySelector('[data-wall]'); window.frames = 0;
      const raf = requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (f) => raf((t) => { frames++; f(t); });
      window.wall = TilesKit.wall(el);`,
    });
    const got = await page.evaluate(`new Promise((done) => {
      const touched = new Set();
      const watch = new MutationObserver((r) => r.forEach((x) => touched.add(x.target.dataset.tile)));
      watch.observe(el, { subtree: true, attributes: true, attributeFilter: ['style'] });
      el.addEventListener('tk-rest', () => {
        const at = frames;
        watch.takeRecords();
        touched.clear();
        setTimeout(() => done([frames - at, touched.size]), 150);
      }, { once: true });
      wall.load({ order: ['b', 'a', 'c', 'd', 'e'] });
    })`);
    expect(got).toEqual([0, 0]);
    await page.close();
  });

  test('tiles stay glued to a container that keeps resizing after a breakpoint, one write per frame', async () => {
    const page = await open(browser, { html: FIVE, width: 900, css: '#root{width:745px}' });
    const got = (await page.evaluate(`new Promise((done) => {
      const writes = new Map();
      const set = CSSStyleDeclaration.prototype.setProperty;
      CSSStyleDeclaration.prototype.setProperty = function (name, ...rest) {
        if (name === 'width') writes.set(this, (writes.get(this) ?? 0) + 1);
        return set.call(this, name, ...rest);
      };
      const tiles = [...el.querySelectorAll(':scope > [data-tile]')];
      const breaks = [], gaps = [], most = [];
      let size = 745;
      el.addEventListener('tk-break', (e) => breaks.push([e.detail.from, e.detail.to]));
      const tick = () => {
        const right = Math.max(...tiles.map((t) => new DOMMatrix(t.style.transform).e + parseFloat(t.style.width)));
        gaps.push(Math.abs(right - el.clientWidth));
        most.push(Math.max(0, ...writes.values()));
        writes.clear();
        if (size === 655) return done({ breaks, late: Math.max(...gaps.slice(-15)), most: Math.max(...most.slice(8)) });
        root.style.width = --size + 'px';
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    })`)) as { breaks: number[][]; late: number; most: number };
    expect(got.breaks).toEqual([[8, 6]]);
    expect(got.late).toBeLessThan(0.1);
    expect(got.most).toBe(1);
    await page.close();
  });

  test.concurrent('reduced motion jumps straight to the target', async () => {
    const page = await open(browser, { html: FIVE, reducedMotion: 'reduce' });
    await page.evaluate(`wall.load({ order: ['b', 'a', 'c', 'd', 'e'] })`);
    const g = await geometry(page);
    expect(g['b']!.slice(0, 2)).toEqual([0, 0]);
    await page.close();
  });

  test.concurrent('without init the wall is a readable grid', async () => {
    const page = await open(browser, {
      html: demo(),
      width: 390,
      start: `window.el = document.querySelector('[data-wall]')`,
    });
    const got = await page.evaluate(`(() => {
      const boxes = [...el.querySelectorAll('[data-tile]')].map((t) => t.getBoundingClientRect());
      const hit = boxes.some((a, i) => boxes.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
      return [getComputedStyle(el).display, hit, boxes.every((b) => b.width >= 140 && b.height >= 140)];
    })()`);
    expect(got).toEqual(['grid', false, true]);
    await page.close();
  });

  test.concurrent('keyboard focus shows a thick ring in the shape of the tile', async () => {
    const page = await open(browser, { html: FIVE });
    await page.keyboard.press('Tab');
    const got = await page.evaluate(
      `(() => { const t = document.activeElement.closest('[data-tile]'); return [t.dataset.tile, t.hasAttribute('data-mark'), getComputedStyle(t, '::after').backgroundColor === getComputedStyle(t).color]; })()`,
    );
    expect(got).toEqual(['a', true, true]);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(`el.querySelectorAll('[data-mark]').length`)).toBe(1);
    await page.close();
  });

  test.concurrent('window tiles cut holes in the scene', async () => {
    const page = await open(browser, {
      html: FIVE.replace('<main data-wall>', '<main data-wall><div data-scene="windows"></div>').replace(
        'data-tile="b"',
        'data-mat="window" data-tile="b"',
      ),
    });
    const box = (await page.evaluate(
      `(() => { const p = getComputedStyle(el).getPropertyValue('--tk-windows'); const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); n.innerHTML = '<path d="' + p.slice(6, -2) + '"/>'; document.body.append(n); const b = n.firstChild.getBBox(); return [b.x, b.y, b.width, b.height]; })()`,
    )) as number[];
    const g = (await geometry(page))['b']!;
    box.forEach((v, i) => expect(Math.abs(v - (g[i] as number))).toBeLessThan(0.05));
    await page.close();
  });
});
