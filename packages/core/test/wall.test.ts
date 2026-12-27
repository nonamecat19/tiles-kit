import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, demo, geometry, launch, open, rest } from './browser.helpers';
import walls from './saved/wall.json';

const saved = walls as unknown as Record<string, { overflow: number; tiles: Awaited<ReturnType<typeof geometry>> }>;

const FIVE = `<main data-wall>${['a', 'b', 'c', 'd', 'e']
  .map(
    (id) =>
      `<div data-tile="${id}" data-w="2" data-label="Tile ${id}"><button data-in type="button">${id}</button></div>`,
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

  test.concurrent.each([390, 768, 1280, 1920])('demo wall lands in its saved places at %i px', async (width) => {
    const css = ':root{--tk-gap:10px;--tk-r:30px;--tk-corner:round;--tk-ring:2}';
    const page = await open(browser, { width, css });
    const a = await geometry(page);
    const { tiles: b, overflow } = saved[width]!;
    expect(Object.keys(a).sort()).toEqual(Object.keys(b).sort());
    for (const id of Object.keys(a)) {
      for (let i = 0; i < 4; i++)
        expect(Math.abs((a[id]![i] as number) - (b[id]![i] as number)), `${id} ${i}`).toBeLessThan(0.02);
      expect(a[id]![4]).toBe(b[id]![4]);
    }
    expect(
      await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'),
    ).toBeLessThanOrEqual(overflow);
    await page.close();
  });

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
    await page.evaluate(`el.insertAdjacentHTML('beforeend', '<div data-tile="f" data-w="3" data-h="2"></div>')`);
    await page.waitForFunction(`wall.info().items.f?.w === 3`);
    await page.evaluate(`el.querySelector('[data-tile="f"]').remove()`);
    await page.waitForFunction(`!wall.info().items.f`);
    await page.evaluate(
      `(() => { const n = { a: 'a', b: 'b', c: 'c', d: 'd', e: 'e' }; for (const t of el.children) t.dataset.area = n[t.dataset.tile]; wall.set({ layout: 'areas', areas: { 4: [['a', 'a', 'b', 'b'], ['c', 'c', 'd', 'e']] } }); })()`,
    );
    await page.waitForFunction(`wall.info().rows === 2`);
    expect(await cellOf(page, 'c')).toEqual([0, 1, 2, 1]);
    await page.evaluate(`wall.set({ areas: { 4: [['a', 'a', 'b', 'b'], ['d', 'e', 'c', 'c']] } })`);
    await page.waitForFunction(`wall.info().items.c.x === 2`);
    await page.close();
  });

  test.concurrent('impossible areas raise tk-error and keep the last layout', async () => {
    const page = await open(browser, { html: FIVE });
    const got = await page.evaluate(`(() => {
      let message = null;
      el.addEventListener('tk-error', (e) => { message = e.detail.error.message; e.preventDefault(); });
      for (const t of el.children) t.dataset.area = t.dataset.tile;
      wall.set({ layout: 'areas', areas: { 4: [['a', 'b', 'a', 'a']] } });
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
    await page.evaluate(`el.querySelector('[data-tile="b"] button').focus(); wall.open('c')`);
    await rest(page);
    expect(
      await page.evaluate(
        `[document.activeElement.dataset.tile, el.querySelector('[data-tile="c"]').getBoundingClientRect().width === el.clientWidth]`,
      ),
    ).toEqual(['c', true]);
    await page.waitForFunction(`getComputedStyle(el.querySelector('[data-tile="a"]')).visibility === 'hidden'`);
    await page.keyboard.press('Escape');
    expect(await page.evaluate(`[wall.opened, document.activeElement.textContent]`)).toEqual([null, 'b']);
    await page.close();
  });

  test.concurrent('save and load round-trip through JSON', async () => {
    const page = await open(browser, { html: FIVE });
    const saved = await page.evaluate(
      `(() => { wall.load({ order: ['e', 'd', 'c', 'b', 'a'], sizes: { a: { w: 3, h: 2 } } }); const s = JSON.stringify(wall.save()); wall.load(null); if (wall.info().order.join('') !== 'abcde' || wall.info().items.a.w !== 2) return 'not reset'; wall.load(JSON.parse(s)); return s === JSON.stringify(wall.save()); })()`,
    );
    expect(saved).toBe(true);
    expect(await order(page)).toBe('edcba');
    expect(((await cellOf(page, 'a')) as number[]).slice(2)).toEqual([3, 2]);
    await page.close();
  });

  test.concurrent('destroy leaves the markup as it was', async () => {
    const page = await open(browser, {
      start: `window.el = document.querySelector('[data-wall]'); for (const e of document.querySelectorAll('[style]')) e.style.cssText = e.style.cssText; window.before = document.body.innerHTML; window.wall = TilesKit.wall(el, { tiles: demoTiles }); window.stage = TilesKit.scene(root)`,
    });
    await page.mouse.move(400, 300);
    await page.mouse.move(420, 320);
    await page.evaluate(`wall.edit(true); wall.open('sky')`);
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
      `(() => { wall.destroy(); window.before = document.body.innerHTML; wall.edit(true); wall.open('a'); wall.set({ gap: 1 }); wall.load({ order: ['b', 'a'] }); })()`,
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

  test.concurrent.each([
    ['before it is attached', `el.remove(); window.wall = TilesKit.wall(el, options); box.append(el)`],
    ['and moved to another container', `window.wall = TilesKit.wall(el, options); box.append(el)`],
  ])('a rail made %s follows the width of its container', async (_, make) => {
    const page = await open(browser, {
      html: `${FIVE.replace('data-wall', 'data-wall data-layout="rail"')}<div id="box" style="overflow:auto;width:500px"></div>`,
      start: `window.el = document.querySelector('[data-wall]');
        window.options = { cell: 200, breaks: { 0: 2, 400: 6 }, tiles: { a: { size: { w: 3, h: 1, upTo: { 2: { w: 1, h: 1 } } } } } };
        ${make}`,
    });
    await page.waitForFunction('wall.info()?.items.a.w === 3');
    await page.evaluate('measured().then(measured)');
    await page.evaluate(`box.style.width = '300px'`);
    await page.waitForFunction('wall.info().items.a.w === 1');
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

  const LISTEN = `
    window.log = [];
    for (const name of ['tk-layout', 'tk-break', 'tk-open', 'tk-order', 'tk-save', 'tk-rest', 'tk-error'])
      el.addEventListener(name, (e) => log.push([name.slice(3), e.detail]));
    window.names = (...only) => log.map(([n]) => n).filter((n) => !only.length || only.includes(n));
    window.details = (name) => log.filter(([n]) => n === name).map(([, d]) => d);
    window.errors = () => details('error').map((d) => d.error.message);
    window.wait = (ms) => new Promise((done) => setTimeout(done, ms));`;
  const listened = async (options: Parameters<typeof open>[1] = {}) => {
    const page = await open(browser, { html: FIVE, ...options });
    await page.evaluate(LISTEN);
    return page;
  };

  test.concurrent('tk-open follows open(), Escape and the removal of the opened tile', async () => {
    const page = await listened();
    expect(
      await page.evaluate(`(() => { wall.open('b').open('b'); return [names(), details('open'), wall.opened]; })()`),
    ).toEqual([['layout', 'open'], [{ id: 'b' }], 'b']);
    await page.evaluate(`el.querySelector('button').focus(); log.length = 0`);
    await page.keyboard.press('Escape');
    expect(await page.evaluate(`[names('layout', 'open'), details('open')]`)).toEqual([
      ['layout', 'open'],
      [{ id: null }],
    ]);
    await page.evaluate(`wall.open('c'); log.length = 0; el.querySelector('[data-tile="c"]').remove()`);
    expect(await page.evaluate(`[details('open'), wall.opened, el.querySelectorAll('[data-away]').length]`)).toEqual([
      [{ id: null }],
      null,
      0,
    ]);
    await page.close();
  });

  test.concurrent('a tile added in the same task can be opened, an unknown one is reported once', async () => {
    const page = await listened();
    const got = await page.evaluate(`(async () => {
      el.insertAdjacentHTML('beforeend', '<div data-tile="f"></div>');
      wall.open('f');
      const first = [wall.opened, names('layout').length];
      await wait(0);
      const layouts = names('layout').length;
      wall.open('ghost').open('ghost');
      const { error } = details('error')[0];
      return [first, layouts, wall.opened, names('error').length, error.name, error.code, error.tiles, error.message];
    })()`);
    expect(got).toEqual([
      ['f', 2],
      2,
      'f',
      1,
      'WallError',
      'unknown-tile',
      ['ghost'],
      'tiles-kit: open("ghost"): the wall has no such tile',
    ]);
    await page.close();
  });

  test.concurrent('batch() gives one layout for any number of changes', async () => {
    const page = await listened();
    const got = await page.evaluate(`(() => {
      wall.batch(() => {
        el.insertAdjacentHTML('beforeend', '<div data-tile="f"></div>');
        wall.set({ gap: 3 }).load({ order: ['f', 'a'], sizes: { a: { w: 2, h: 2 } } });
        wall.batch(() => wall.open('f'));
      });
      const { gap, order, items } = wall.info();
      const first = [names('layout').length, gap, order.join(''), items.a.w, wall.opened, details('open')];
      log.length = 0;
      wall.batch(() => {});
      const nothing = names('layout').length;
      try { wall.batch(() => { wall.set({ gap: 4 }); throw new Error('no'); }); } catch {}
      return [first, nothing, wall.info().gap, names('layout').length];
    })()`);
    expect(got).toEqual([[1, 3, 'fabcde', 2, 'f', [{ id: 'f' }]], 0, 4, 1]);
    expect(await order(page)).toBe('fabcde');
    await page.close();
  });

  test.concurrent('save and load know a tile added in the same task, also from a tk-layout listener', async () => {
    const page = await listened();
    const got = await page.evaluate(`(() => {
      window.calls = 0;
      el.addEventListener('tk-layout', () => { calls++; wall.save(); });
      el.insertAdjacentHTML('beforeend', '<div data-tile="f"></div>');
      const saved = wall.save().order.join('');
      el.insertAdjacentHTML('beforeend', '<div data-tile="g"></div>');
      wall.load({ order: ['g', 'f'] });
      return [saved, calls, wall.info().order.join('')];
    })()`);
    expect(got).toEqual(['abcdef', 3, 'gfabcde']);
    expect(await order(page)).toBe('gfabcde');
    await page.close();
  });

  test.concurrent('tk-save comes once for each arrow key that changes something, after tk-order', async () => {
    const page = await listened();
    await page.evaluate(
      `wall.edit(true); el.querySelector('[data-tile="a"]').focus(); wall.load({ order: ['a', 'b', 'c', 'e', 'd'] }); wall.set({ gap: 3 }).open('b').open(null); log.length = 0`,
    );
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Shift+ArrowUp');
    expect(await page.evaluate(`[names('save', 'order'), wall.save().sizes]`)).toEqual([[], {}]);
    await page.keyboard.press('ArrowRight');
    expect(await page.evaluate(`names('save', 'order')`)).toEqual(['order', 'save']);
    await page.keyboard.press('Shift+ArrowDown');
    expect(await page.evaluate(`[names('save', 'order'), JSON.stringify(details('save').at(-1))]`)).toEqual([
      ['order', 'save', 'save'],
      JSON.stringify({ order: ['b', 'a', 'c', 'e', 'd'], sizes: { a: { w: 2, h: 2 } } }),
    ]);
    expect(await page.evaluate(`JSON.stringify(details('save').at(-1)) === JSON.stringify(wall.save())`)).toBe(true);
    await page.close();
  });

  test.concurrent('tk-save comes once for a drag that changed something', async () => {
    const page = await listened();
    await page.evaluate(`wall.edit(true); log.length = 0`);
    const [ax, ay] = await middle(page, 'a');
    const [cx, cy] = await middle(page, 'c');
    await page.mouse.move(ax, ay);
    await page.mouse.down();
    await page.mouse.move(cx, cy, { steps: 4 });
    expect(await page.evaluate(`names('save', 'order')`)).toEqual([]);
    await page.mouse.up();
    expect(await page.evaluate(`names('save', 'order')`)).toEqual(['order', 'save']);
    await page.evaluate(`wall.settled()`);
    await page.evaluate(`log.length = 0`);
    const [bx, by] = await middle(page, 'b');
    await page.mouse.move(bx, by);
    await page.mouse.down();
    await page.mouse.move(bx + 12, by + 8, { steps: 3 });
    await page.mouse.up();
    expect(await page.evaluate(`names('save', 'order')`)).toEqual([]);
    await page.close();
  });

  test.concurrent('a tile sized with the grip is saved, one that returns to its size is not', async () => {
    const page = await listened();
    await page.evaluate(`wall.edit(true); log.length = 0`);
    const grip = async () => {
      const box = (await page.locator('[data-grip]').boundingBox())!;
      return [box.x + 18, box.y + 18] as const;
    };
    const cell = (await page.evaluate('wall.info().cell')) as number;
    const [x, y] = await grip();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + cell, y, { steps: 3 });
    expect(await cellOf(page, 'a')).toEqual([0, 0, 3, 1]);
    await page.mouse.move(x, y, { steps: 3 });
    await page.mouse.up();
    expect(await cellOf(page, 'a')).toEqual([0, 0, 2, 1]);
    expect(await page.evaluate(`[names('save'), wall.save().sizes]`)).toEqual([[], {}]);
    await page.evaluate('wall.settled()');
    await page.mouse.move(...(await grip()));
    await page.mouse.down();
    await page.mouse.move(x + cell, y, { steps: 3 });
    await page.evaluate('wall.edit(false)');
    expect(await page.evaluate(`[names('save', 'order'), details('save')[0].sizes]`)).toEqual([
      ['save'],
      { a: { w: 3, h: 1 } },
    ]);
    await page.mouse.up();
    expect(await page.evaluate(`names('save').length`)).toBe(1);
    await page.close();
  });

  test.concurrent('a listener may end the wall or remove a tile during tk-order', async () => {
    const page = await listened();
    const faults: string[] = [];
    page.on('pageerror', (error) => faults.push(error.message));
    await page.evaluate(
      `el.addEventListener('tk-order', () => el.querySelector('[data-tile="c"]').remove(), { once: true }); wall.edit(true); el.querySelector('[data-tile="a"]').focus()`,
    );
    await page.keyboard.press('ArrowRight');
    expect(await order(page)).toBe('bade');
    expect(await page.evaluate(`wall.info().order.join('')`)).toBe('bade');
    await page.evaluate(`el.addEventListener('tk-order', () => { wall.destroy(); window.before = root.innerHTML; })`);
    await page.keyboard.press('ArrowRight');
    await page.evaluate('wait(100)');
    expect(await page.evaluate(`[root.innerHTML === before, names('save').length]`)).toEqual([true, 1]);
    expect(faults).toEqual([]);
    await page.close();
  });

  test.concurrent('a wrong value is reported once, not while resizing, and again after a fix', async () => {
    const warned: string[] = [];
    const page = await listened({ css: '#root{width:900px}' });
    page.on('console', (message) => message.type() === 'warning' && warned.push(message.text()));
    const got = await page.evaluate(`(async () => {
      const clock = el.querySelector('[data-tile="b"]');
      clock.dataset.w = '3x';
      await wait(0);
      const out = [errors()];
      const { error } = details('error')[0];
      out.push([error.code, error.tiles]);
      wall.refresh();
      root.style.width = '800px';
      await measured();
      root.style.width = '500px';
      await measured();
      out.push(errors().length);
      clock.dataset.w = '3';
      await wait(0);
      clock.dataset.w = '3x';
      await wait(0);
      out.push(errors().length);
      el.addEventListener('tk-error', (e) => e.preventDefault());
      clock.dataset.w = '-1';
      await wait(0);
      out.push(errors().at(-1));
      return out;
    })()`);
    const text = (value: string) => `tiles-kit: tile "b" has data-w="${value}". Expected a whole number of at least 1.`;
    expect(got).toEqual([[text('3x')], ['invalid-value', ['b']], 1, 2, text('-1')]);
    expect(warned).toEqual([text('3x'), text('3x')]);
    await page.close();
  });

  test.concurrent('wrong wall settings are named, right ones are not', async () => {
    const page = await listened({ css: ':root{--tk-corner:bevl;--tk-stiff:200}' });
    const got = await page.evaluate(`(async () => {
      wall.refresh();
      Object.assign(el.dataset, { gap: 'wide', joint: '12px', fill: '', corner: 'round' });
      await wait(0);
      el.dataset.joint = 'tight';
      await wait(0);
      wall.set({ gap: 5, joint: 'gap' });
      return [errors(), wall.info().gap, details('error').map((d) => [d.error.code, d.error.tiles])];
    })()`);
    expect(got).toEqual([
      [
        'tiles-kit: the wall has data-gap="wide". Expected a number.',
        'tiles-kit: the wall has data-joint="tight". Expected equal, gap or a number.',
      ],
      5,
      [
        ['invalid-value', []],
        ['invalid-value', []],
      ],
    ]);
    await page.close();
  });

  test.concurrent('wrong options are named and skipped, in creation, set and a resize', async () => {
    const page = await listened({ css: '#root{width:1000px}' });
    const got = await page.evaluate(`(async () => {
      el.dataset.gap = '9';
      await wait(0);
      const before = wall.info();
      wall.set({
        gap: '12px', r: NaN, cols: '6', breaks: '0:2 500:4', layout: 'mason', corner: 'bevl', nest: 'x', joint: 'tight', stiff: 'fast', fill: 'no',
      });
      const said = errors().splice(0);
      const { gap, r, cols, width, height } = wall.info();
      const kept = [gap, r === before.r, cols === before.cols, width, height === before.height];
      root.style.width = '900px';
      await measured();
      const resized = [wall.info().gap, wall.info().width];
      log.length = 0;
      wall.set({ gap: undefined, r: null, layout: 'flow', corner: 'bevel', nest: 'cut', joint: 3, stiff: 200, fill: true, cols: -1, breaks: { 0: 2, 500: 0 } });
      const second = errors().splice(0);
      log.length = 0;
      wall.set({ cols: 6, breaks: { 0: 2 } });
      const fine = [errors(), wall.info().cols];
      wall.set({ cols: undefined });
      return { said, kept, resized, second, fine: [...fine, wall.info().cols] };
    })()`);
    const text = (rest: string) => `tiles-kit: the wall has the option ${rest}.`;
    expect(got).toEqual({
      said: [
        text('gap: "12px". Expected a number'),
        text('r: NaN. Expected a number'),
        text('corner: "bevl". Expected round, squircle or bevel'),
        text('joint: "tight". Expected equal, gap or a number'),
        text('nest: "x". Expected cut, inset or plain'),
        text('layout: "mason". Expected dense, flow, columns, rows, areas or rail'),
        text('fill: "no". Expected true or false'),
        text('stiff: "fast". Expected a number'),
        text('cols: "6". Expected a whole number of at least 1'),
        text('breaks: "0:2 500:4". Expected { [width]: columns } with whole numbers of columns'),
      ],
      kept: [9, true, true, 1000, true],
      resized: [9, 900],
      second: [
        text('cols: -1. Expected a whole number of at least 1'),
        text('breaks: {"0":2,"500":0}. Expected { [width]: columns } with whole numbers of columns'),
      ],
      fine: [[], 6, 2],
    });
    await page.close();
  });

  test.concurrent('a dragged tile that leaves the page ends the drag', async () => {
    const page = await listened();
    await page.evaluate(`wall.edit(true); log.length = 0`);
    const drag = () => page.evaluate(`el.dataset.drag`);
    const [ax, ay] = await middle(page, 'a');
    const [cx, cy] = await middle(page, 'c');
    await page.mouse.move(ax, ay);
    await page.mouse.down();
    await page.mouse.move(cx, cy, { steps: 4 });
    expect(await drag()).toBe('move');
    await page.evaluate(`el.querySelector('[data-tile="a"]').remove()`);
    expect(await drag()).toBeUndefined();
    await page.mouse.move(cx + 5, cy);
    await page.mouse.up();
    await page.evaluate(`wall.settled()`);
    expect(await drag()).toBeUndefined();
    expect(await page.evaluate(`names('save', 'order')`)).toEqual([]);
    const [bx, by] = await middle(page, 'b');
    const [ex, ey] = await middle(page, 'e');
    await page.mouse.move(bx, by);
    await page.mouse.down();
    await page.mouse.move(ex, ey, { steps: 4 });
    expect(await drag()).toBe('move');
    await page.mouse.up();
    expect(await drag()).toBeUndefined();
    expect(await page.evaluate(`names('save', 'order')`)).toEqual(['order', 'save']);
    await page.close();
  });

  test.concurrent('errors found at creation reach a listener that was there first', async () => {
    const page = await open(browser, {
      html: FIVE.replaceAll('data-tile="b"', 'data-tile="a"'),
      css: ':root{--tk-corner:bevl}',
      start: `window.el = document.querySelector('[data-wall]'); window.got = [];
        el.addEventListener('tk-error', (e) => { e.preventDefault(); got.push([e.detail.error.code, e.detail.error.message, e.detail.error.tiles]); });
        window.wall = TilesKit.wall(el)`,
    });
    expect(await page.evaluate('got')).toEqual([
      ['invalid-value', 'tiles-kit: the wall has --tk-corner="bevl". Expected round, squircle or bevel.', []],
      ['duplicate-id', 'tiles-kit: two tiles share the id "a"', ['a']],
    ]);
    await page.close();
  });

  test.concurrent('an area error has a code and the tiles, and comes again after a fix', async () => {
    const page = await listened();
    const got = await page.evaluate(`(() => {
      const good = { 4: [['a', 'b', 'c', null], ['d', 'd', 'e', null]] };
      const bad = { 4: [['a', 'b', 'a', 'a']] };
      wall.set({ layout: 'areas', areas: bad });
      wall.refresh();
      wall.set({ areas: good });
      const rows = wall.info().rows;
      wall.set({ areas: bad });
      return [rows, details('error').map((d) => [d.error.code, d.error.tiles])];
    })()`);
    expect(got).toEqual([
      2,
      [
        ['areas', ['a']],
        ['areas', ['a']],
      ],
    ]);
    await page.close();
  });

  test.concurrent('size, plain size and cut follow the user, tiles, attributes, default', async () => {
    const page = await listened({
      html: '<main data-wall><div data-tile="a" data-w="2" data-h="2" data-cut="br"></div><div data-tile="b" data-slot="a"></div><div data-tile="constructor"></div><div data-tile="__proto__" data-w="2"></div></main>',
      options: { tiles: { a: { size: { w: 3, h: 2, upTo: { 6: { w: 2, h: 3 } } }, sizePlain: { w: 4, h: 1 } } } },
    });
    const got = await page.evaluate(`(() => {
      const size = (id) => { const i = wall.info().items[id]; return [i.w, i.h]; };
      const host = () => wall.info().items.b.host;
      const out = [size('a'), host(), size('constructor'), size('__proto__')];
      wall.set({ cols: 6 });
      out.push(size('a'));
      wall.set({ cols: undefined, nest: 'plain' });
      out.push(size('a'));
      wall.set({ nest: undefined, tiles: JSON.parse('{"a":{"cut":{}},"__proto__":{"size":{"w":1,"h":2}},"gone":{"size":{"w":1,"h":1}}}') });
      out.push(size('a'), host(), size('__proto__'));
      wall.load({ sizes: { a: { w: 4, h: 4 } } });
      out.push(size('a'));
      wall.load(null).set({ tiles: { a: { size: undefined, cut: undefined } } });
      out.push(size('a'), host());
      wall.set({ tiles: undefined, nest: 'plain' });
      out.push(size('a'), names('error').length);
      return out;
    })()`);
    expect(got).toEqual([
      [3, 2],
      'a',
      [1, 1],
      [2, 1],
      [2, 3],
      [4, 1],
      [2, 2],
      null,
      [1, 2],
      [4, 4],
      [2, 2],
      'a',
      [2, 2],
      0,
    ]);
    await page.close();
  });

  test.concurrent(
    'the record of tiles is read again on refresh, attributes and options in one task lay out once',
    async () => {
      const page = await listened();
      const got = await page.evaluate(`(async () => {
      const tiles = { a: { size: { w: 3, h: 1 } } };
      el.children[1].dataset.w = '1';
      wall.set({ tiles, gap: 4 });
      await measured();
      const out = [names('layout').length, wall.info().items.a.w, wall.info().items.b.w];
      tiles.a = { size: { w: 1, h: 2 } };
      el.children[1].dataset.w = '3';
      wall.refresh();
      await measured();
      out.push(names('layout').length, wall.info().items.a.w, wall.info().items.b.w);
      return out;
    })()`);
      expect(got).toEqual([1, 3, 1, 2, 1, 3]);
      await page.close();
    },
  );

  test.concurrent('a wall changed while hidden has the new sizes when it is shown at the same width', async () => {
    const page = await listened();
    const got = await page.evaluate(`(async () => {
      root.style.display = 'none';
      await measured();
      el.children[0].dataset.w = '3';
      wall.set({ tiles: { b: { size: { w: 1, h: 2 } } } });
      el.insertAdjacentHTML('beforeend', '<div data-tile="f" data-w="4"></div>');
      await measured();
      const hidden = [names('layout').length, wall.save().order.join('')];
      root.style.display = '';
      await measured();
      const { a, b, f } = wall.info().items;
      return [hidden, names('layout').length, a.w, b.h, f.w];
    })()`);
    expect(got).toEqual([[0, 'abcdef'], 1, 3, 2, 4]);
    await page.close();
  });

  test.concurrent('load() in the creating task does not move the tiles, a later one does', async () => {
    const page = await open(browser, {
      html: FIVE,
      start: `window.el = document.querySelector('[data-wall]'); window.wall = TilesKit.wall(el).load({ order: ['b', 'a', 'c', 'd', 'e'] }); window.x = new DOMMatrix(el.querySelector('[data-tile="b"]').style.transform).e; window.moved = el.hasAttribute('data-moving')`,
    });
    expect(await page.evaluate('[x, moved]')).toEqual([0, false]);
    await page.evaluate(`wall.load(null)`);
    expect(await page.evaluate(`el.hasAttribute('data-moving')`)).toBe(true);
    await page.close();
  });

  test.concurrent('settled() waits for motion, resolves at rest and on destroy', async () => {
    const page = await listened();
    const got = await page.evaluate(`(async () => {
      const out = [];
      await wall.settled();
      wall.load({ order: ['b', 'a', 'c', 'd', 'e'] });
      let done = false;
      const settled = wall.settled().then(() => { done = true; });
      await measured();
      out.push(done);
      await settled;
      out.push(el.hasAttribute('data-moving'), names('rest').length);
      wall.load(null);
      const last = wall.settled();
      wall.destroy();
      await last;
      await wall.settled();
      return out;
    })()`);
    expect(got).toEqual([false, false, 1]);
    await page.close();
  });

  test.concurrent('settled() waits for the quiet time of a resize that starts no springs', async () => {
    const page = await listened({ css: '#root{width:900px}' });
    const got = await page.evaluate(`(async () => {
      await measured();
      root.style.width = '890px';
      await moving();
      await wall.settled();
      return [el.hasAttribute('data-moving'), names('rest').length];
    })()`);
    expect(got).toEqual([false, 0]);
    await page.close();
  });

  test.concurrent('settled() resolves at once with reduced motion', async () => {
    const page = await listened({ reducedMotion: 'reduce' });
    expect(
      await page.evaluate(
        `(async () => { wall.load({ order: ['b', 'a', 'c', 'd', 'e'] }); let done = false; wall.settled().then(() => { done = true; }); await null; await null; return done; })()`,
      ),
    ).toBe(true);
    await page.close();
  });

  test.concurrent('walls and scenes take a selector, have one handle and name a missing element', async () => {
    const page = await listened();
    const got = await page.evaluate(`(() => {
      const fault = (run) => { try { run(); return 'none'; } catch (e) { return e.name + ': ' + e.message; } };
      const { wall: make, scene } = TilesKit;
      const stage = scene('#root');
      const before = names('layout').length;
      const same = make('[data-wall]') === wall && make(el) === wall;
      const quiet = names('layout').length === before;
      make(el, { gap: 2 });
      const again = scene(root, { stiff: 30 }) === stage && stage.set({ stiff: undefined }) === stage && stage.element === root;
      stage.destroy();
      stage.destroy();
      return [same, quiet, wall.info().gap, again, scene(root) !== stage, fault(() => make(null)), fault(() => make('#none')), fault(() => scene(undefined))];
    })()`);
    const late = 'Check the selector and that the script runs after the markup.';
    expect(got).toEqual([
      true,
      true,
      2,
      true,
      true,
      `TypeError: tiles-kit: wall() needs an element, got null. ${late}`,
      'TypeError: tiles-kit: wall() found no element for "#none"',
      `TypeError: tiles-kit: scene() needs an element, got undefined. ${late}`,
    ]);
    await page.close();
  });

  test.concurrent('a wall inside a frame of the same page works', async () => {
    const page = await listened();
    const got = await page.evaluate(`(async () => {
      const frame = document.createElement('iframe');
      document.body.append(frame);
      frame.contentDocument.body.innerHTML = el.outerHTML;
      const inner = TilesKit.wall(frame.contentDocument.querySelector('[data-wall]'));
      inner.element.insertAdjacentHTML('beforeend', '<div data-tile="f" data-w="2"></div>');
      await wait(0);
      return inner.info().items.f?.w;
    })()`);
    expect(got).toBe(2);
    await page.close();
  });

  test.concurrent('data-bare removes the look of a button tile, without it nothing changes', async () => {
    const page = await open(browser, {
      html: FIVE.replace('data-in type="button">a<', 'data-in data-bare type="button">a<'),
      css: '[data-tile]{--tk-ink:rgb(9,8,7)}',
    });
    const got = await page.evaluate(`[...el.querySelectorAll('button')].slice(0, 2).map((b) => {
      const css = getComputedStyle(b);
      return [css.borderTopWidth === '0px', css.color === 'rgb(9, 8, 7)'];
    })`);
    expect(got).toEqual([
      [true, true],
      [false, false],
    ]);
    await page.close();
  });
});
