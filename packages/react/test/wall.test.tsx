import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { bundle, load, render } from './harness';
import { Scene } from './scenes';

let script = '';
beforeAll(async () => {
  script = await bundle('./scenes.client.tsx');
}, 60000);

const FRAMES = `const frames = async (n) => { while (n--) await new Promise(requestAnimationFrame); };`;
const layoutsOf = (page: Page, run: string) =>
  page.evaluate(
    `(async () => { ${FRAMES} await frames(3); const before = layouts; ${run}; await frames(4); return layouts - before; })()`,
  );
const span = (page: Page, id: string) =>
  page.evaluate(`(() => { const t = stage.info().items[${JSON.stringify(id)}]; return t && t.w + 'x' + t.h; })()`);
const dom = (page: Page) =>
  page.evaluate(`[...document.querySelectorAll('[data-wall]>[data-tile]')].map((e) => e.dataset.tile).join()`);
const settled = (page: Page) => page.evaluate('stage.settled()');
const pass = (page: Page, count: number) => page.evaluate(`(async () => { ${FRAMES} await frames(${count}); })()`);
const placed = (page: Page) => page.evaluate('JSON.stringify(info.items)');
const restUntilMoved = async (page: Page, x: number, y: number, before: unknown) => {
  let step = 0;
  await expect
    .poll(async () => {
      await page.mouse.move(x + (++step % 2), y);
      return placed(page);
    })
    .not.toBe(before);
};
const middle = async (page: Page, id: string) => {
  const box = (await page.locator(`[data-tile="${id}"]`).boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
};

test('the server sends the base size and a single cut as attributes', () => {
  const { body } = render(<Scene name="late" strict={false} />);
  expect(body).toMatch(/data-tile="late" data-w="2" data-h="1" data-cut="br" data-cut-w="1" data-cut-h="1"/);
  expect(body).not.toContain('upTo');
});

describe.each(BROWSERS)('the React wall in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const open = async (scene: string, { strict = true, motion = false } = {}) => {
    const strictly = String(strict);
    const markup = render(<Scene name={scene} strict={strict} />);
    const opened = await load(browser, script, markup, { motion, data: { story: scene, strict: strictly } });
    await opened.page.waitForSelector('[data-wall][data-ready]');
    return opened;
  };

  describe.each([true, false])('strict mode %s', (strict) => {
    test('one layout for each change, none for equal inline objects', async () => {
      const { page, problems, log } = await open('board', { strict });
      expect(await span(page, 'clock')).toBe('2x2');
      expect(await layoutsOf(page, 'set({ round: 1 })')).toBe(0);
      expect(await layoutsOf(page, 'set({ tiles: { clock: { w: 2, h: 2 }, mail: { w: 2, h: 1 } } })')).toBe(0);
      expect(await layoutsOf(page, 'set({ tiles: { clock: { w: 3, h: 1 } } })')).toBe(1);
      expect([await span(page, 'clock'), await span(page, 'mail')]).toEqual(['3x1', '1x1']);
      expect(await layoutsOf(page, 'set({ tiles: { clock: { w: 1, h: 2 } }, gap: 20 })')).toBe(1);
      expect(await span(page, 'clock')).toBe('1x2');
      expect(
        await layoutsOf(page, 'set({ tiles: { clock: { w: 4, h: 2, upTo: { 4: { w: 2, h: 1 } } } }, tone: "b" })'),
      ).toBe(1);
      expect(await span(page, 'clock')).toBe('2x1');
      expect(await layoutsOf(page, 'set({ cuts: { clock: { br: { w: 1, h: 1 } } } })')).toBe(1);
      expect(
        await layoutsOf(page, `set({ order: ['clock', 'mail', 'map', 'extra'], tiles: { extra: { w: 3, h: 1 } } })`),
      ).toBe(1);
      expect([await span(page, 'extra'), await span(page, 'notes')]).toEqual(['3x1', undefined]);
      expect(
        await layoutsOf(page, `set({ order: ['new', 'extra', 'clock'], tiles: { new: { w: 2, h: 2 } }, gap: 5 })`),
      ).toBe(1);
      expect([await dom(page), await span(page, 'new'), await span(page, 'extra')]).toEqual([
        'new,extra,clock',
        '2x2',
        '1x1',
      ]);
      expect(await layoutsOf(page, `set({ order: ['clock', 'extra', 'new'] })`)).toBe(1);
      expect(await page.evaluate('stage.save().order.join()')).toBe('clock,extra,new');
      expect(await layoutsOf(page, `set({ gap: undefined })`)).toBe(1);
      expect(await page.evaluate('info.gap')).not.toBe(5);
      const sizes = 'sizes: { clock: { w: 2, h: 3 } }';
      expect(await layoutsOf(page, `set({ gap: 7, ${sizes} })`)).toBe(1);
      expect([await span(page, 'clock'), await page.evaluate('info.gap')]).toEqual(['2x3', 7]);
      expect(await layoutsOf(page, `set({ gap: 8, opened: 'extra' })`)).toBe(1);
      expect(await page.evaluate('[stage.opened, info.gap]')).toEqual(['extra', 8]);
      expect(
        await layoutsOf(
          page,
          `set({ gap: 9, editing: false, opened: 'late', sizes: { late: { w: 3, h: 2 } }, order: ['late', 'new', 'clock'], tiles: { late: { w: 1, h: 1 } } })`,
        ),
      ).toBe(1);
      expect(await page.evaluate('[stage.opened, info.gap, stage.save().order.join()]')).toEqual([
        'late',
        9,
        'late,new,clock',
      ]);
      expect([await dom(page), await span(page, 'late')]).toEqual(['late,new,clock', '3x2']);
      expect(await layoutsOf(page, `set({ gap: 10, opened: null, order: ['clock', 'late'] })`)).toBe(1);
      expect(await page.evaluate('[stage.opened, info.gap]')).toEqual([null, 10]);
      expect(await log()).toEqual([]);
      expect(problems).toEqual([]);
      await page.close();
    });

    test('a tile that changes by itself gives one layout', async () => {
      const { page, problems, log } = await open('plain', { strict });
      const wide = () => page.evaluate(`info.items.grower.w + 'x' + info.items.grower.h`);
      expect(await wide()).toBe('1x1');
      expect(await layoutsOf(page, 'grow({ w: 2, h: 2 })')).toBe(1);
      expect(await wide()).toBe('2x2');
      expect(await layoutsOf(page, 'grow({ w: 2, h: 2 })')).toBe(0);
      expect(await layoutsOf(page, 'grow({ w: 3, h: 1, upTo: { 3: { w: 2, h: 2 } } })')).toBe(1);
      expect(await layoutsOf(page, `set({ ids: ['a', 'b', 'c', 'd'] })`)).toBe(1);
      expect(await page.evaluate('info.items.d.w')).toBe(2);
      expect(await layoutsOf(page, `set({ ids: ['a', 'b', 'c', 'constructor'] })`)).toBe(1);
      expect(await page.evaluate('info.items.constructor.w')).toBe(2);
      expect(await log()).toEqual([]);
      expect(problems).toEqual([]);
      await page.close();
    });
  });

  test('repeated ids are reported once and recover', async () => {
    const { page, problems, log } = await open('plain');
    await page.evaluate(`set({ ids: ['a', 'b', 'b'] })`);
    await expect.poll(log).toEqual(['duplicate-id b']);
    expect(await layoutsOf(page, `set({ ids: ['a', 'b', 'c'] })`)).toBe(1);
    expect(await page.evaluate('Object.keys(info.items).join()')).toBe('a,b,c,grower');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('plain children: the wall moves the nodes and only reports', async () => {
    const { page, problems, log } = await open('plain');
    await page.locator('[data-tile="a"]').focus();
    await page.keyboard.press('ArrowRight');
    expect(await dom(page)).toBe('b,a,c,grower');
    expect(await log()).toEqual(['order b,a,c,grower']);
    await page.keyboard.press('Shift+ArrowRight');
    expect(await log()).toEqual(['order b,a,c,grower', 'sizes {"a":{"w":2,"h":1}}']);
    await page.keyboard.press('ArrowRight');
    expect((await log()).filter((line) => line.startsWith('sizes'))).toHaveLength(1);
    expect(problems).toEqual([]);
    await page.close();
  });

  test.each(['board', 'plain'])('a tile keeps the focus through every keyboard move, scene %s', async (scene) => {
    const { page, problems } = await open(scene);
    const focused = () => page.evaluate('document.activeElement.dataset.tile');
    const ids = String(await dom(page)).split(',');
    const seen = new Set<unknown>();
    for (const id of ids) {
      await page.locator(`[data-tile="${id}"]`).focus();
      for (const key of [...ids.map(() => 'ArrowLeft'), ...ids.map(() => 'ArrowRight')]) {
        await page.keyboard.press(key);
        await page.evaluate(`(async () => { ${FRAMES} await frames(2); })()`);
        expect([key, await focused()]).toEqual([key, id]);
        seen.add(await dom(page));
      }
    }
    expect(seen.size).toBeGreaterThan(ids.length);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('accepted and refused changes of order, sizes and the opened tile', async () => {
    const { page, problems, log } = await open('sized');
    const saved = () => page.evaluate('JSON.stringify(stage.save())');
    const start = '{"order":["clock","mail","map","notes"],"sizes":{"mail":{"w":1,"h":2}}}';
    expect(await saved()).toBe(start);
    expect(await span(page, 'mail')).toBe('1x2');

    await page.evaluate('set({ refuse: true })');
    await page.locator('[data-tile="clock"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(log).toEqual(['order mail,clock,map,notes']);
    await expect.poll(saved).toBe(start);
    expect(await dom(page)).toBe('clock,mail,map,notes');
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(async () => (await log()).length).toBe(2);
    await expect.poll(saved).toBe(start);
    expect(await span(page, 'clock')).toBe('2x2');
    await page.evaluate(`stage.open('map')`);
    await expect.poll(async () => (await log()).at(-1)).toBe('opened map');
    await expect.poll(() => page.evaluate('stage.opened')).toBe(null);

    await page.evaluate('set({ refuse: false })');
    await page.locator('[data-tile="clock"]').focus();
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(async () => (await log()).at(-1)).toBe('sizes {"mail":{"w":1,"h":2},"clock":{"w":3,"h":2}}');
    await expect.poll(() => span(page, 'clock')).toBe('3x2');
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await log()).at(-1)).toBe('order mail,clock,map,notes');
    await expect.poll(() => dom(page)).toBe('mail,clock,map,notes');
    expect(await page.evaluate('document.activeElement.dataset.tile')).toBe('clock');
    const lines = (await log()).length;
    expect((await log()).filter((line) => line.startsWith('sizes'))).toHaveLength(2);
    expect(await layoutsOf(page, 'set({ sizes: {} })')).toBe(1);
    expect([await span(page, 'clock'), await span(page, 'mail')]).toEqual(['2x2', '2x1']);
    expect(await layoutsOf(page, 'set({ sizes: { map: { w: 2, h: 99 }, mail: { w: 0, h: 1 } } })')).toBe(1);
    expect(await span(page, 'map')).toBe('2x8');
    expect(await layoutsOf(page, 'set({ round: 5 })')).toBe(0);
    expect(await log()).toHaveLength(lines);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a tile added and opened in one update, closed by Escape and by leaving', async () => {
    const { page, problems, log } = await open('sized');
    await page.evaluate(`set({ order: ['clock', 'extra'], opened: 'extra' })`);
    expect(await page.evaluate('stage.opened')).toBe('extra');
    expect(await log()).toEqual([]);
    await page.keyboard.press('Escape');
    await expect.poll(log).toEqual(['opened null']);
    await page.evaluate(`set({ opened: 'clock' })`);
    expect(await page.evaluate('stage.opened')).toBe('clock');
    await page.evaluate(`set({ order: ['extra'] })`);
    await expect.poll(log).toEqual(['opened null', 'opened null']);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('an opened tile that comes later, alone or from Suspense, is opened then', async () => {
    const { page, problems, log } = await open('awaited');
    const opened = () => page.evaluate('stage.opened');
    expect(await opened()).toBe(null);
    await page.evaluate('set({ gap: 12 })');
    expect(await layoutsOf(page, 'set({ more: true })')).toBeLessThanOrEqual(2);
    expect(await opened()).toBe('mail');
    await page.evaluate(`set({ opened: 'slow', slow: true })`);
    expect(await opened()).toBe('mail');
    await page.evaluate('release()');
    await expect.poll(opened).toBe('slow');
    await page.evaluate(`set({ opened: 'mail' })`);
    expect(await opened()).toBe('mail');
    expect(await log()).toEqual([]);
    await page.evaluate('set({ more: false })');
    await expect.poll(log).toEqual(['opened null']);
    expect(await opened()).toBe(null);
    await page.evaluate('set({ more: true })');
    await expect.poll(opened).toBe('mail');
    await page.evaluate('set({ opened: null, more: false })');
    await page.evaluate('set({ more: true })');
    expect(await opened()).toBe(null);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('api.load() reports the order and the sizes, and both can be refused', async () => {
    const { page, problems, log } = await open('sized');
    const saved = () => page.evaluate('JSON.stringify(stage.save())');
    const start = await saved();
    const next = '{"order":["mail","clock","map","notes"],"sizes":{"map":{"w":2,"h":2}}}';
    await page.evaluate(`stage.load(${next})`);
    await expect.poll(log).toEqual(['order mail,clock,map,notes', 'sizes {"map":{"w":2,"h":2}}']);
    await page.evaluate('set({ round: 1 })');
    expect(await saved()).toBe(next);
    await page.evaluate(`stage.load(${next})`);
    expect(await log()).toHaveLength(2);
    await page.evaluate('set({ refuse: true })');
    await page.evaluate(`stage.load(${start})`);
    await expect
      .poll(async () => (await log()).slice(2))
      .toEqual(['order clock,mail,map,notes', 'sizes {"mail":{"w":1,"h":2}}']);
    await expect.poll(saved).toBe(next);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a wall that starts with sizes and an order stands still', async () => {
    const { page, problems } = await open('sized', { motion: true });
    expect(await page.evaluate('layouts > 0')).toBe(true);
    const moved = await page.evaluate(`(async () => { ${FRAMES}
      const look = () => [...document.querySelectorAll('[data-tile]')].map((t) => t.style.cssText).join();
      const first = look(); let changes = 0;
      for (let i = 0; i < 10; i++) { await frames(1); if (look() !== first) changes++; }
      return changes; })()`);
    expect(moved).toBe(0);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('rendering again and changing tiles during a drag does not cancel it', async () => {
    const { page, problems, log } = await open('sized', { motion: true });
    await page.evaluate('set({ sizes: {} })');
    await settled(page);
    const [ax, ay] = await middle(page, 'clock');
    const [bx, by] = await middle(page, 'notes');
    await page.evaluate(`window.timer = setInterval(() => set({ round: Math.random() }), 10)`);
    await page.mouse.move(ax, ay);
    await page.mouse.down();
    await page.mouse.move((ax + bx) / 2, (ay + by) / 2, { steps: 4 });
    const drag = () => page.locator('[data-wall]').getAttribute('data-drag');
    expect(await drag()).toBe('move');
    await pass(page, 6);
    expect(await drag()).toBe('move');
    await page.evaluate(`set({ tiles: { clock: { w: 2, h: 2 }, mail: { w: 1, h: 1 }, map: { w: 2, h: 1 } } })`);
    expect([await drag(), await span(page, 'map'), await span(page, 'mail')]).toEqual(['move', '2x1', '1x1']);
    await page.evaluate(`set({ gap: 14 })`);
    expect(await drag()).toBe('move');
    const [cx, cy] = await middle(page, 'notes');
    const start = await placed(page);
    await page.mouse.move(cx, cy, { steps: 6 });
    await restUntilMoved(page, cx, cy, start);
    expect(await log()).toEqual([]);
    await page.mouse.up();
    await expect.poll(async () => (await log()).length).toBe(1);
    expect((await log())[0]).toMatch(/^order /);
    const order = (await log())[0]!.slice(6);
    expect(order).not.toBe('clock,mail,map,notes');
    await expect.poll(() => dom(page)).toBe(order);
    await page.evaluate('clearInterval(timer)');
    expect(await page.evaluate('stage.save().order.join()')).toBe(order);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a refused drag goes back, a grip drag reports the size', async () => {
    const { page, problems, log } = await open('sized', { motion: true });
    await page.evaluate('set({ sizes: {}, refuse: true })');
    await settled(page);
    const [ax, ay] = await middle(page, 'mail');
    const [bx, by] = await middle(page, 'notes');
    await page.mouse.move(ax, ay);
    await page.mouse.down();
    const start = await placed(page);
    await page.mouse.move(bx, by, { steps: 6 });
    await restUntilMoved(page, bx, by, start);
    await page.mouse.up();
    await expect.poll(async () => (await log()).length).toBe(1);
    await settled(page);
    expect(await page.evaluate('stage.save().order.join()')).toBe('clock,mail,map,notes');
    expect(await dom(page)).toBe('clock,mail,map,notes');
    expect((await middle(page, 'mail')).map(Math.round)).toEqual([ax, ay].map(Math.round));

    await page.evaluate('set({ refuse: false })');
    const grip = (await page.locator('[data-grip]').boundingBox())!;
    const cell = (await page.evaluate('info.cell + info.gap')) as number;
    const [x, y] = [grip.x + grip.width / 2, grip.y + grip.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + cell, { steps: 5 });
    await page.evaluate('set({ round: 9 })');
    expect(await page.locator('[data-wall]').getAttribute('data-drag')).toBe('size');
    await page.mouse.up();
    await expect.poll(async () => (await log()).at(-1)).toBe('sizes {"mail":{"w":2,"h":2}}');
    await expect.poll(() => span(page, 'mail')).toBe('2x2');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('inline labels with an onLayout that sets state settle and stay current', async () => {
    const { page, problems } = await open('board');
    expect(await layoutsOf(page, 'set({ labelled: true })')).toBe(1);
    expect(await layoutsOf(page, 'set({ gap: 21 })')).toBe(1);
    const clock = page.locator('[data-tile="clock"]');
    expect(await clock.getAttribute('aria-roledescription')).toBe('tile a');
    expect(await layoutsOf(page, `set({ tone: 'b' })`)).toBe(1);
    expect(await clock.getAttribute('aria-roledescription')).toBe('tile b');
    await clock.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => page.locator('[data-wall]+*+[aria-live]').textContent()).toBe('clock moved b');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a tile that hydrates later has its base size before, and no message after', async () => {
    const { page, problems, log } = await open('late');
    const wide = () => page.evaluate('info.items.late.w');
    expect(await wide()).toBe(2);
    expect(await log()).toEqual([]);
    expect(await layoutsOf(page, 'release()')).toBe(1);
    await expect.poll(log).toEqual(['late', 'late']);
    expect(await wide()).toBe(3);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a tile changed while the wall is hidden has its size when shown', async () => {
    const { page, problems } = await open('board');
    await page.evaluate(`document.getElementById('app').style.display = 'none'`);
    expect(await layoutsOf(page, 'set({ tiles: { clock: { w: 4, h: 1 } } })')).toBe(0);
    await page.evaluate(`document.getElementById('app').style.display = ''`);
    await expect.poll(() => span(page, 'clock')).toBe('4x1');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a pressable tile is a bare button with the name', async () => {
    const { page, problems, log } = await open('press');
    const button = page.getByRole('button', { name: 'Add an alarm' });
    await button.click();
    expect(await log()).toEqual(['press']);
    expect(
      await button.evaluate((el) => {
        const { borderTopWidth, backgroundColor, color } = getComputedStyle(el);
        return [borderTopWidth, backgroundColor, color === getComputedStyle(el.parentElement!).color];
      }),
    ).toEqual(['0px', 'rgba(0, 0, 0, 0)', true]);
    const tile = page.locator('[data-tile="add"]');
    expect([await tile.getAttribute('aria-label'), await tile.getAttribute('data-label')]).toEqual([null, 'Alarm']);
    expect(await page.locator('[data-tile="still"]').getAttribute('aria-label')).toBe('Quiet');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('the api has no way to break the lifecycle and is taken back', async () => {
    const { page, problems } = await open('board');
    expect(await page.evaluate(`Object.keys(stage).sort().join()`)).toBe(
      'element,info,load,open,opened,refresh,save,settled',
    );
    expect(await page.evaluate(`[stage.open('map'), stage.refresh(), stage.load(null)].join()`)).toBe(',,');
    await page.evaluate('unmount()');
    expect(await page.evaluate('stage')).toBe(null);
    expect(await page.evaluate(`document.getElementById('app').innerHTML`)).toBe('');
    expect(problems).toEqual([]);
    await page.close();
  });
});
