import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch, measured, open } from './browser.helpers';

const tile = (id: string, more = '') =>
  `<div data-tile="${id}" data-w="2" ${more}><button data-in type="button">${id}</button></div>`;
const FIVE = `<main data-wall>${['a', 'b', 'c', 'd', 'e'].map((id) => tile(id)).join('')}</main>`;
const CLEAR = [false, ''];

const marked = (page: Page) =>
  page.evaluate(
    `[el.hasAttribute('data-moving'), [...el.querySelectorAll('[data-tile][data-moving]')].map((t) => t.dataset.tile).join('')]`,
  );
const wait = (page: Page, ms: number) => page.evaluate(`new Promise((done) => setTimeout(done, ${ms}))`);
const watchWrites = (page: Page) =>
  page.evaluate(`(() => {
    window.writes = [];
    new MutationObserver((records) => records.forEach((r) => writes.push(r.attributeName)))
      .observe(el, { subtree: true, attributes: true });
  })()`);
const logRest = (page: Page) =>
  page.evaluate(`(() => {
    window.rests = [];
    el.addEventListener('tk-rest', () => {
      rests.push([el.hasAttribute('data-moving'), [...el.querySelectorAll('[data-tile][data-moving]')].map((t) => t.dataset.tile).join('')]);
      Promise.resolve().then(() => { if (window.writes) writes.length = 0; });
    });
  })()`);
const middle = async (page: Page, id: string) => {
  const box = (await page.locator(`[data-tile="${id}"]`).boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
};
const lookOf = (id: string) => `(() => {
    const t = el.querySelector('[data-tile="${id}"]');
    return [getComputedStyle(t).filter, getComputedStyle(t, '::before').background, getComputedStyle(t, '::after').background, getComputedStyle(el).filter];
  })()`;
const look = (page: Page, id: string) => page.evaluate(lookOf(id)) as Promise<string[]>;
const FAR = '54321px';
const lights = (page: Page, test: string) =>
  page.evaluate(
    `[...el.querySelectorAll('[data-tile]')].filter((t) => { const x = t.style.getPropertyValue('--tk-px'), y = t.style.getPropertyValue('--tk-py'); return ${test}; }).map((t) => t.dataset.tile).join('')`,
  );
const light = (page: Page) => lights(page, `x && y && x !== '${FAR}' && y !== '${FAR}'`);
const dark = (page: Page) => lights(page, `x === '${FAR}' && y === '${FAR}'`);
const frame = (page: Page) =>
  page.evaluate(
    '(async () => { for (let i = 0; i < 4; i++) await new Promise((done) => requestAnimationFrame(done)); })()',
  );
const faded = (page: Page) =>
  page.evaluate(`(async () => {
    for (let calm = 0; calm < 4; calm = el.getAnimations({ subtree: true }).length ? 0 : calm + 1)
      await new Promise((done) => requestAnimationFrame(done));
  })()`);
const countTimeInFrames = (page: Page) =>
  page.evaluate(`(() => {
    const timers = new Map();
    let last = 0, now = 0;
    window.frameTime = () => now;
    window.setTimeout = (run, ms = 0) => { timers.set(++last, { run, at: now + ms }); return last; };
    window.clearTimeout = (id) => timers.delete(id);
    const tick = () => {
      now += 1000 / 60;
      for (const [id, { run, at }] of [...timers]) if (at <= now && timers.delete(id)) run();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  })()`);

describe.each(BROWSERS)('%s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('a reorder marks only the tiles that move and is over at tk-rest', async () => {
    const page = await open(browser, { html: FIVE });
    await watchWrites(page);
    await logRest(page);
    expect(await marked(page)).toEqual(CLEAR);
    await page.evaluate(`wall.load({ order: ['a', 'b', 'c', 'e', 'd'] })`);
    expect(await marked(page)).toEqual([true, 'ed']);
    await page.waitForFunction('rests.length === 1');
    await wait(page, 250);
    expect(await page.evaluate('[rests, writes]')).toEqual([[CLEAR], []]);
    expect(await marked(page)).toEqual(CLEAR);
    await page.close();
  });

  test.concurrent('tiles that arrive early keep the mark until the last one lands', async () => {
    const page = await open(browser, { html: FIVE, options: { stagger: 120 } });
    const got = await page.evaluate(`new Promise((done) => {
      const flips = [];
      new MutationObserver((records) => flips.push(records
        .filter((r) => r.target !== el).map((r) => r.target.dataset.tile + r.target.hasAttribute('data-moving')).sort().join(' ')))
        .observe(el, { subtree: true, attributes: true, attributeFilter: ['data-moving'] });
      el.addEventListener('tk-rest', () => setTimeout(() => done(flips), 50));
      wall.load({ order: ['e', 'd', 'c', 'b', 'a'] });
    })`);
    const ids = ['a', 'b', 'd', 'e'];
    expect(got).toEqual([ids.map((id) => `${id}true`).join(' '), ids.map((id) => `${id}false`).join(' ')]);
    await page.close();
  });

  test.concurrent('a leaning tile has the shadow of motion, its own body, and all of its look at rest', async () => {
    const page = await open(browser, { html: FIVE, css: LOOK + MOVE, options: { tilt: 4 } });
    await faded(page);
    const [shadow, ...rest] = await look(page, 'b');
    const other = await look(page, 'c');
    const [x, y] = await middle(page, 'b');
    await page.mouse.move(x + 20, y + 20);
    await page.waitForFunction(`el.querySelector('[data-tile="b"]').hasAttribute('data-lean')`);
    expect(await marked(page)).toEqual(CLEAR);
    await page.waitForFunction(
      `getComputedStyle(el.querySelector('[data-tile="b"]')).filter.includes('rgb(13, 13, 13)')`,
    );
    expect((await look(page, 'b')).slice(1)).toEqual(rest);
    expect(await look(page, 'c')).toEqual(other);
    await page.mouse.move(x, 890);
    await page.waitForFunction(`!el.querySelector('[data-lean]')`);
    expect(await page.evaluate(`el.querySelector('[data-tile="b"]').style.transform`)).not.toContain('rotate');
    await page.waitForFunction(
      `getComputedStyle(el.querySelector('[data-tile="b"]')).filter === ${JSON.stringify(shadow)}`,
    );
    expect(await look(page, 'b')).toEqual([shadow, ...rest]);
    await page.close();
  });

  test.concurrent('neighbours take turns to follow the light and all of them catch up', async () => {
    const page = await open(browser, { html: FIVE, options: { breaks: { 0: 12 } }, css: LIT, width: 700 });
    const at = async (x: number) => {
      await page.mouse.move(x, 40);
      await page.waitForFunction(
        `[...el.querySelectorAll('[data-tile]')].every((t) => Math.abs(parseFloat(t.style.getPropertyValue('--tk-px')) - (${x} - t.getBoundingClientRect().left)) <= 1)`,
      );
      await frame(page);
    };
    await at(300);
    expect(await light(page)).toBe('abcde');
    const got = (await page.evaluate(`(async () => {
      const box = el.getBoundingClientRect();
      const frames = [];
      let touched = new Set();
      const seen = new MutationObserver((records) => records.forEach((r) => touched.add(r.target.dataset.tile)));
      seen.observe(el, { subtree: true, attributes: true, attributeFilter: ['style'] });
      const target = document.elementFromPoint(320, 40);
      target.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: 320, clientY: 40 }));
      for (let i = 0; i < 6; i++) {
        await new Promise((done) => requestAnimationFrame(done));
        frames.push(touched.size);
        touched = new Set();
      }
      const late = [...el.querySelectorAll('[data-tile]')].filter((t) =>
        Math.abs(parseFloat(t.style.getPropertyValue('--tk-px')) - (320 - t.getBoundingClientRect().left)) > 1);
      return { frames, late: late.length, hovered: target.closest('[data-tile]').dataset.tile, box: box.left };
    })()`)) as { frames: number[]; late: number };
    expect(got.late).toBe(0);
    expect(Math.max(...got.frames)).toBeLessThan(5);
    expect(got.frames.reduce((a, b) => a + b)).toBe(5);
    expect(got.frames.slice(3)).toEqual([0, 0, 0]);
    await page.close();
  });

  test.concurrent('a dragged tile is marked once it moves and until it lands', async () => {
    const page = await open(browser, { html: FIVE });
    await logRest(page);
    await page.evaluate('wall.edit(true)');
    const [x, y] = await middle(page, 'a');
    await page.mouse.move(x, y);
    await page.mouse.down();
    expect(await marked(page)).toEqual(CLEAR);
    await page.mouse.move(x + 20, y + 10, { steps: 3 });
    await page.waitForFunction('rests.length === 1');
    expect(await marked(page)).toEqual([true, 'a']);
    await page.mouse.up();
    await page.waitForFunction('rests.length === 2');
    expect(await page.evaluate('rests[1]')).toEqual(CLEAR);
    expect(await marked(page)).toEqual(CLEAR);
    await page.close();
  });

  test('a resizing container marks every tile without flicker, then the marks clear', async () => {
    const page = await open(browser, { html: FIVE, css: '#root{width:900px}' });
    await countTimeInFrames(page);
    await measured(page);
    await logRest(page);
    const got = (await page.evaluate(`new Promise((done) => {
      const flips = [], states = new Set();
      let last = 0;
      new MutationObserver((records) => records.forEach((r) => flips.push([r.target.dataset.tile ?? 'wall', r.target.hasAttribute('data-moving')])))
        .observe(el, { subtree: true, attributes: true, attributeFilter: ['data-moving'] });
      let size = 900;
      const tick = () => {
        if (size < 895) states.add(el.querySelectorAll('[data-tile][data-moving]').length + (el.hasAttribute('data-moving') ? 10 : 0));
        if (size === 860) {
          last = frameTime();
          const poll = () => {
            if (el.hasAttribute('data-moving')) return requestAnimationFrame(poll);
            done({ flips: flips.length, states: [...states], after: frameTime() - last, left: el.querySelectorAll('[data-moving]').length, rests: rests.length });
          };
          return poll();
        }
        root.style.width = --size + 'px';
        requestAnimationFrame(tick);
      };
      tick();
    })`)) as { flips: number; states: number[]; after: number; left: number; rests: number };
    expect(got).toMatchObject({ flips: 12, states: [15], left: 0, rests: 0 });
    expect(got.after).toBeGreaterThan(90);
    expect(got.after).toBeLessThan(1000);
    await page.close();
  });

  test.concurrent('after a resize over a breakpoint nothing is written once tk-rest has fired', async () => {
    const page = await open(browser, { html: FIVE, css: '#root{width:745px}' });
    await measured(page);
    await watchWrites(page);
    await logRest(page);
    await page.evaluate(`new Promise((done) => {
      let size = 745;
      const tick = () => {
        if (rests.length || size === 640) return done();
        root.style.width = --size + 'px';
        requestAnimationFrame(tick);
      };
      tick();
    })`);
    await page.waitForFunction('rests.length === 1');
    await wait(page, 250);
    expect(await page.evaluate('[rests, writes]')).toEqual([[CLEAR], []]);
    await page.close();
  });

  test('springs that settle during a resize wait for the quiet period to report rest', async () => {
    const page = await open(browser, { html: FIVE, css: '#root{width:900px}' });
    await countTimeInFrames(page);
    await measured(page);
    await watchWrites(page);
    await logRest(page);
    const during = await page.evaluate(`new Promise((done) => {
      const places = [];
      let size = 900, same = 0;
      wall.load({ order: ['b', 'a', 'c', 'd', 'e'] });
      const tick = () => {
        places.push([...el.querySelectorAll('[data-tile]')].map((t) => t.style.transform).join());
        same = places.at(-1) === places.at(-3) ? same + 1 : 0;
        if (places.length > 90 && same > 20) return done(rests.length);
        size = size === 900 ? 899 : 900;
        root.style.width = size + 'px';
        requestAnimationFrame(tick);
      };
      tick();
    })`);
    expect(during).toBe(0);
    await page.waitForFunction('rests.length === 1');
    await wait(page, 250);
    expect(await page.evaluate('[rests, writes]')).toEqual([[CLEAR], []]);
    await page.close();
  });

  test.concurrent('a breakpoint that moves the wall itself causes no jump on the next update', async () => {
    const page = await open(browser, {
      html: FIVE,
      options: { breaks: { 0: 2, 700: 6 } },
      css: '#root{width:900px}main{width:var(--w,720px);margin-left:20px}main[data-cols="2"]{margin-left:80px}',
    });
    await measured(page);
    await logRest(page);
    await page.evaluate(`root.style.setProperty('--w', '600px')`);
    await page.waitForFunction('rests.length === 1');
    const jump = await page.evaluate(`(() => {
      const at = () => Math.round(el.querySelector('[data-tile="a"]').getBoundingClientRect().x);
      const before = at();
      wall.load({ order: ['a', 'b', 'c', 'e', 'd'] });
      return [el.dataset.cols, before, at()];
    })()`);
    expect(jump).toEqual(['2', 80, 80]);
    await page.close();
  });

  test.concurrent('a window that depends on the column count is found when the breakpoint is crossed', async () => {
    const page = await open(browser, {
      html: FIVE,
      css: '#root{width:900px}[data-cols="4"]>[data-tile="b"]{--tk-window:1}',
    });
    await measured(page);
    await logRest(page);
    expect(await page.evaluate(`[el.dataset.cols, el.style.getPropertyValue('--tk-windows')]`)).toEqual(['8', '']);
    await page.evaluate(`root.style.width = '450px'`);
    await page.waitForFunction('rests.length === 1');
    expect(await page.evaluate('el.dataset.cols')).toBe('4');
    expect(await page.evaluate(`el.style.getPropertyValue('--tk-windows')`)).toMatch(/^path\("M\d/);
    await page.close();
  });

  test.concurrent('a theme switch that moves the tiles still fades the body with the text', async () => {
    const page = await open(browser, {
      html: FIVE,
      css: `[data-theme=t]{--tk-gap:8px;--tk-body:rgb(255,255,255);--tk-ink:rgb(0,0,0)}
        [data-theme=u]{--tk-gap:20px;--tk-body:rgb(0,0,0);--tk-ink:rgb(255,255,255)}`,
    });
    await faded(page);
    const [moving, body, ink] = (await page.evaluate(`(async () => {
      root.dataset.theme = 'u';
      await null;
      for (const fade of el.getAnimations({ subtree: true })) fade.pause();
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const tile = el.querySelector('[data-tile="b"]');
      return [
        tile.hasAttribute('data-moving'),
        getComputedStyle(tile, '::before').backgroundColor,
        getComputedStyle(tile).color,
      ];
    })()`)) as [boolean, string, string];
    expect(moving).toBe(true);
    expect(body).not.toBe('rgb(0, 0, 0)');
    expect(ink).not.toBe('rgb(255, 255, 255)');
    await page.close();
  });

  test.concurrent('the first measurement after creation is not a resize', async () => {
    const page = await open(browser, {
      html: FIVE,
      css: '#root{width:900px}',
      start: `window.el = document.querySelector('[data-wall]'); window.wall = TilesKit.wall(el); root.style.width = '880px'`,
    });
    await page.waitForFunction('wall.info().width === 880');
    expect(await marked(page)).toEqual(CLEAR);
    await page.close();
  });

  const LOOK = `
    [data-tile]{--tk-body:linear-gradient(red,blue);--tk-body-alt:rgb(1,1,1);--tk-rim:rgb(2,2,2);--tk-shadow:drop-shadow(rgb(3,3,3) 0px 4px 4px);--tk-press-time:.3s}
    #root{--tk-wall-shadow:drop-shadow(rgb(4,4,4) 0px 1px 0px)}`;
  const MOVE = `
    [data-tile]{--tk-move-body:rgb(11,11,11);--tk-move-rim:rgb(12,12,12);--tk-move-shadow:drop-shadow(rgb(13,13,13) 0px 1px 0px)}
    #root{--tk-move-wall-shadow:drop-shadow(rgb(14,14,14) 0px 2px 0px)}`;
  const HOLD = `root.style.width = (el.clientWidth - 10) + 'px'; await moving();`;

  test.concurrent('without motion variables a moving tile looks the same', async () => {
    const page = await open(browser, { html: FIVE, css: LOOK });
    await faded(page);
    const still = [await look(page, 'a'), await look(page, 'b')];
    await page.evaluate(
      `for (const n of [el, ...el.querySelectorAll('[data-tile]')]) n.setAttribute('data-moving', '')`,
    );
    expect([await look(page, 'a'), await look(page, 'b')]).toEqual(still);
    await page.close();
  });

  test.concurrent('motion variables apply only in motion and start no transitions', async () => {
    const page = await open(browser, { html: FIVE, css: LOOK + MOVE });
    await faded(page);
    const still = [await look(page, 'a'), await look(page, 'b')];
    expect(still[0]![1]).toContain('rgb(1, 1, 1)');
    expect(still[1]![1]).toContain('linear-gradient');
    const { looks, fades } = (await page.evaluate(
      `(async () => { ${HOLD} return { looks: [${lookOf('a')}, ${lookOf('b')}], fades: el.getAnimations({ subtree: true }).length }; })()`,
    )) as { looks: string[][]; fades: number };
    for (const [shadow, body, rim, wallShadow] of looks) {
      expect(shadow).toContain('rgb(13, 13, 13)');
      expect(body).toContain('rgb(11, 11, 11)');
      expect(body).not.toContain('gradient');
      expect(rim).toContain('rgb(12, 12, 12)');
      expect(wallShadow).toContain('rgb(14, 14, 14)');
    }
    expect(fades).toBe(0);
    await page.waitForFunction(`!el.hasAttribute('data-moving')`);
    expect(await page.evaluate('el.getAnimations({ subtree: true }).length')).toBe(0);
    expect([await look(page, 'a'), await look(page, 'b')]).toEqual(still);
    await page.close();
  });

  test.concurrent('selected, marked, pressed and material tiles keep their look in motion', async () => {
    const html = FIVE.replace('data-tile="d"', 'data-mat="line" data-tile="d"');
    const css = `${LOOK}${MOVE}[data-tile]{--tk-ink:rgb(20,20,20);--tk-press-shadow:drop-shadow(rgb(21,21,21) 0px 1px 0px)}#root{--tk-pick:rgb(22,22,22)}`;
    const page = await open(browser, { html, css });
    const move = `for (const n of [el, ...el.querySelectorAll('[data-tile]')]) n.setAttribute('data-moving', '')`;
    await page.evaluate(move);
    const [, body, rim] = await look(page, 'd');
    expect(body).not.toContain('rgb(11, 11, 11)');
    expect(rim).toContain('rgb(20, 20, 20)');
    await page.keyboard.press('Tab');
    expect((await look(page, 'a'))[2]).toContain('rgb(20, 20, 20)');
    const [x, y] = await middle(page, 'b');
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.evaluate(move);
    await page.waitForFunction(
      `getComputedStyle(el.querySelector('[data-tile="b"]')).filter.includes('rgb(21, 21, 21)')`,
    );
    await page.mouse.up();
    await page.evaluate(`document.activeElement.blur(); wall.edit(true); ${move}`);
    expect((await look(page, 'a'))[2]).toContain('rgb(22, 22, 22)');
    await page.close();
  });

  const LIT = '[data-tile]{--tk-rim:radial-gradient(320px circle at var(--tk-px,20%) var(--tk-py,0%),#fff,#000 70%)}';
  const ROW = `<main data-wall>${['a', 'b', 'c', 'd', 'e', 'f'].map((id) => tile(id)).join('')}</main>`;

  test.concurrent('the pointer light follows only tiles within reach and turns the others flat once', async () => {
    const page = await open(browser, { html: ROW, options: { breaks: { 0: 12 } }, css: LIT, width: 1800 });
    const untouched = await look(page, 'a');
    expect(untouched[2]).toContain('20% 0%');
    await page.mouse.move(20, 40);
    await frame(page);
    expect(await light(page)).toBe('ab');
    expect(await dark(page)).toBe('cdef');
    expect(await page.evaluate(`el.querySelector('[data-tile="a"]').style.getPropertyValue('--tk-px')`)).toBe('20px');
    await page.mouse.move(1780, 40);
    await frame(page);
    expect(await light(page)).toBe('ef');
    expect(await dark(page)).toBe('abcd');
    expect(await look(page, 'a')).not.toEqual(untouched);
    expect(await page.evaluate(`el.style.getPropertyValue('--tk-px')`)).toBe('');
    await page.evaluate(`(() => {
      window.touched = new Set();
      new MutationObserver((records) => records.forEach((r) => touched.add(r.target.dataset.tile)))
        .observe(el, { subtree: true, attributes: true, attributeFilter: ['style'] });
      wall.refresh();
    })()`);
    await page.mouse.move(1770, 45, { steps: 5 });
    await frame(page);
    expect(await page.evaluate(`[...touched].sort().join('')`)).toBe('ef');
    await page.close();
  });

  test.concurrent('a tile out of reach is painted as if it had the real pointer distance', async () => {
    const glass = ROW.replace('data-tile="b"', 'data-mat="glass" data-tile="b"');
    const page = await open(browser, {
      html: glass,
      options: { breaks: { 0: 12 } },
      css: `${LIT}body{background:#246}`,
      width: 1800,
    });
    const shot = (id: string) => page.locator(`[data-tile="${id}"]`).screenshot();
    const fallback = await shot('a');
    await page.mouse.move(1780, 40);
    await frame(page);
    expect(await dark(page)).toBe('abcd');
    const flat = [await shot('a'), await shot('b')];
    expect(flat[0]!.equals(fallback)).toBe(false);
    await page.evaluate(`for (const t of el.querySelectorAll('[data-tile]')) {
      t.style.setProperty('--tk-px', (1780 - new DOMMatrix(getComputedStyle(t).transform).e).toFixed(0) + 'px');
      t.style.setProperty('--tk-py', '40px');
    }`);
    await frame(page);
    expect((await shot('a')).equals(flat[0]!)).toBe(true);
    expect((await shot('b')).equals(flat[1]!)).toBe(true);
    await page.close();
  });

  test.concurrent('only tiles that use the light are written to', async () => {
    const html = FIVE.replace('data-tile="b"', 'data-mat="glass" data-tile="b"').replace(
      'data-tile="c"',
      'style="--tk-light:1" data-tile="c"',
    );
    const page = await open(browser, { html, css: '[data-tile]{--tk-rim:red}' });
    await page.mouse.move(500, 60);
    await frame(page);
    expect(await light(page)).toBe('bc');
    await page.evaluate(`el.querySelector('[data-tile="b"]').removeAttribute('data-mat')`);
    await frame(page);
    await page.mouse.move(505, 60);
    await frame(page);
    expect(await light(page)).toBe('c');
    expect(await dark(page)).toBe('');
    await page.evaluate(`el.querySelector('[data-tile="c"]').style.removeProperty('--tk-light'); wall.refresh()`);
    await page.mouse.move(510, 60);
    await frame(page);
    expect(await light(page)).toBe('');
    await watchWrites(page);
    await page.mouse.move(400, 50, { steps: 5 });
    await frame(page);
    expect(await page.evaluate('writes')).toEqual([]);
    await page.close();
  });

  test.concurrent('a light that appears only on hover reaches every hovered tile', async () => {
    const page = await open(browser, {
      html: FIVE,
      css: '[data-tile]:hover{--tk-rim:radial-gradient(200px circle at var(--tk-px,0) var(--tk-py,0),red,blue)}',
    });
    for (const id of ['a', 'b', 'c']) {
      const box = (await page.locator(`[data-tile="${id}"]`).boundingBox())!;
      await page.mouse.move(box.x + 40, box.y + 40);
      await frame(page);
      expect((await look(page, id))[2]).toMatch(/at (39|40|41)px 40px/);
    }
    expect(await page.evaluate(`el.style.getPropertyValue('--tk-px')`)).toBe('');
    await page.close();
  });

  test.concurrent('a hover style without a light causes no writes', async () => {
    const page = await open(browser, {
      html: FIVE,
      css: '[data-tile]{--tk-rim:red}[data-tile]:hover{--tk-shadow:none}',
    });
    await page.mouse.move(20, 20);
    await frame(page);
    await watchWrites(page);
    for (const id of ['b', 'c', 'a']) {
      await page.mouse.move(...(await middle(page, id)));
      await frame(page);
    }
    expect(await light(page)).toBe('');
    expect(
      await page.evaluate(
        `[...el.querySelectorAll('[data-tile]')].filter((t) => t.style.getPropertyValue('--tk-px')).length`,
      ),
    ).toBe(0);
    await page.close();
  });

  test.concurrent.each(['resize', 'drag'])('destroy during a %s clears marks and timers', async (kind) => {
    const page = await open(browser, {
      html: FIVE,
      start: `
        window.timers = new Set();
        const set = window.setTimeout.bind(window), clear = window.clearTimeout.bind(window);
        window.setTimeout = (run, ms) => { const id = set(() => { timers.delete(id); run(); }, ms); timers.add(id); return id; };
        window.clearTimeout = (id) => { timers.delete(id); clear(id); };
        window.el = document.querySelector('[data-wall]');
        window.wall = TilesKit.wall(el);`,
    });
    await measured(page);
    const end = `window.seen = el.hasAttribute('data-moving'); window.held = timers.size; wall.destroy(); window.pending = timers.size;`;
    if (kind === 'resize') {
      await page.evaluate(`(async () => { ${HOLD} ${end} })()`);
      expect(await page.evaluate('held')).toBe(1);
    } else {
      await page.evaluate('wall.edit(true)');
      const [x, y] = await middle(page, 'a');
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 40, y + 20, { steps: 3 });
      await page.evaluate(end);
    }
    expect(await page.evaluate('[seen, pending, document.querySelectorAll("[data-moving]").length]')).toEqual([
      true,
      0,
      0,
    ]);
    await watchWrites(page);
    await wait(page, 250);
    expect(await page.evaluate('writes')).toEqual([]);
    await page.close();
  });
});
