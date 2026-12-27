import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { presets, resolveTheme } from '@tiles-kit/themes';
import type { ThemeName } from '@tiles-kit/themes';
import { themeValues } from '../../src/components/theme/skin';
import type { Skin } from '../../src/components/theme/skin';
import { shadowRings } from '../../src/components/wall/shadow';
import { createModel, plan, resolveSettings } from '../../src/index';
import type { Settings } from '../../src/index';
import { BROWSERS, PRESETS, lowContrast, useStage } from './harness';
import { BOARD, WIDTH } from './wall.specs';

const MOVES = { context: { reducedMotion: 'no-preference' } } as const;
const IDS = BOARD.map(({ id }) => id);
const CSS = readFileSync(new URL('../../../core/css/core.css', import.meta.url), 'utf8');

type Place = [id: string, x: number, y: number, w: number, h: number];

const tile = (page: Page, id: string) => page.getByTestId(`tile-${id}`);
const places = (page: Page) =>
  page.evaluate(`(() => {
    const room = stage.element.getBoundingClientRect();
    return [...stage.element.querySelectorAll('[data-testid^="tile-"]:not([data-testid="tile-grip"])')].map((e) => {
      const b = e.getBoundingClientRect();
      return [e.dataset.testid.slice(5), b.left - room.left, b.top - room.top, b.width, b.height];
    }).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  })()`) as Promise<Place[]>;
const near = (now: Place[], wanted: Place[], slack = 0.1) => {
  expect(now.map(([id]) => id)).toEqual(wanted.map(([id]) => id));
  now.forEach(([id, ...box], i) =>
    box.forEach((v, n) =>
      expect(Math.abs(v - (wanted[i]![n + 1] as number)), `${id} ${n}: ${v}, ${wanted[i]}`).toBeLessThan(slack),
    ),
  );
};
const planned = (settings: Partial<Settings>, width = WIDTH, order: string[] = IDS): Place[] =>
  plan({ specs: BOARD, width, settings: resolveSettings(settings), model: { ...createModel(), order } })
    .targets.map(({ id, box: [l, t, r, b] }): Place => [id, l, t, r - l, b - t])
    .sort((a, b) => (a[0] < b[0] ? -1 : 1));
const wallOf = (theme: string) => resolveTheme(presets[theme as ThemeName]).wall as Partial<Settings>;
const set = (page: Page, patch: string) => page.evaluate(`set(${patch})`);
const settled = (page: Page) => page.evaluate('stage.settled()');
const order = (page: Page) => page.evaluate('stage.save().order.join()');
const inDom = (page: Page) =>
  page.evaluate(
    `[...stage.element.querySelectorAll('[data-testid^="tile-"]:not([data-testid="tile-grip"])')].map((e) => e.dataset.testid.slice(5)).join()`,
  );
const span = (page: Page, id: string) =>
  page.evaluate(`(({ w, h }) => w + 'x' + h)(info.items[${JSON.stringify(id)}])`);
const said = (page: Page) => page.getByRole('status').textContent();
const middle = async (page: Page, id: string) => {
  const { x, y, width, height } = (await tile(page, id).boundingBox())!;
  return [x + width / 2, y + height / 2] as const;
};
const layouts = (page: Page, change: string) =>
  page.evaluate(`(async () => {
    const before = layouts;
    ${change};
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    return layouts - before;
  })()`);
const without = (log: string[], word = 'rest') => log.filter((line) => line !== word);

const touch = (page: Page, type: string, [x, y]: readonly [number, number], id = 'clock') =>
  page.evaluate(
    `(({ type, x, y, id }) => {
      window.touched = type === 'touchstart' ? document.elementFromPoint(x, y) : window.touched;
      const target = window.touched ?? document.querySelector('[data-testid="tile-' + id + '"]');
      const one = { identifier: 7, target, clientX: x, clientY: y, pageX: x + scrollX, pageY: y + scrollY, force: 1 };
      const event = new Event(type, { bubbles: true, cancelable: true });
      const down = type === 'touchend' || type === 'touchcancel' ? [] : [one];
      Object.defineProperties(event, { touches: { value: down }, targetTouches: { value: down }, changedTouches: { value: [one] } });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    })(${JSON.stringify({ type, x, y, id })})`,
  );
const isHeld = (page: Page, id: string) =>
  tile(page, id).evaluate((el) => (el as HTMLElement).style.transform.includes('scale(1.03'));

describe.each(BROWSERS)('the native wall in %s', (name) => {
  const native = useStage(name, './wall.scene.tsx');
  const web = useStage(name, './wall.web.ts');

  test.each(['masonry', 'flaps', 'keys', 'porcelain'])(
    'stands like the plan and like the web wall: %s',
    async (theme) => {
      const { page } = await native.open('board', { theme });
      const got = await places(page);
      near(got, planned(wallOf(theme)));
      const other = await web.open('{}', { theme });
      await other.page.addStyleTag({ content: CSS });
      await other.page.evaluate('stage.refresh().settled()');
      near(got, await places(other.page));
      const outlines = (one: Page, read: string) =>
        one.evaluate(
          `Object.fromEntries([...document.querySelectorAll('[data-testid^="tile-"]')].map((e) => [e.dataset.testid, ${read}]))`,
        );
      const tidy = (all: unknown) =>
        Object.entries(all as Record<string, string>).map(([id, d]) => [
          id,
          d.match(/[A-Z]|-?[\d.]+/g)!.map((part) => (/[A-Z]/.test(part) ? part : Number(part) + 0)),
        ]);
      expect(
        tidy(await outlines(page, `e.querySelector('div[style*="clip-path"]').style.clipPath.match(/M[^"]*/)[0]`)),
      ).toEqual(tidy(await outlines(other.page, `e.style.getPropertyValue('--tk-path').match(/M[^"]*/)[0]`)));
      await Promise.all([page.close(), other.page.close()]);
    },
  );

  test.each([
    { layout: 'columns', gap: 6 },
    { layout: 'rows', aspect: 0.8 },
    { layout: 'flow', nest: 'plain', fill: true },
    { nest: 'inset', inset: 9, seat: 'round' },
    { corner: 'squircle', joint: 'gap', r: 40 },
  ] as Partial<Settings>[])('takes the options %o', async (options) => {
    const { page } = await native.open('board');
    await set(page, `{ settings: ${JSON.stringify(options)} }`);
    near(await places(page), planned({ ...wallOf('masonry'), ...options }));
    await page.close();
  });

  test('draws body, rim and a clip that follow the outline', async () => {
    const { page } = await native.open('board', { theme: 'keys' });
    const drawn = (await tile(page, 'map').evaluate((el) => {
      const d = [...el.querySelectorAll('path')].map((p) => p.getAttribute('d')!);
      return { d, clip: (el.querySelector('div[style*="clip-path"]') as HTMLElement).style.clipPath };
    })) as { d: string[]; clip: string };
    const [first] = drawn.d;
    expect(drawn.d.length).toBeGreaterThan(3);
    expect(first).toMatch(/^M.+Z$/);
    expect(drawn.d.at(-1)!.startsWith(first!)).toBe(true);
    expect(drawn.d.at(-1)!.length).toBeGreaterThan(first!.length);
    expect(drawn.clip.length).toBeGreaterThan(20);
    await page.close();
  });

  test('a cut lets the pointer and the eye through to the wall', async () => {
    const { page } = await native.open('board');
    await set(
      page,
      `{ specs: [{ id: 'one', size: { w: 3, h: 2 }, cut: { br: { w: 1, h: 1 } } }], tile: { style: { backgroundColor: 'red' } } }`,
    );
    const { x, y, width, height } = (await tile(page, 'one').boundingBox())!;
    const color = async (px: number, py: number) => {
      const shot = await page.screenshot({ clip: { x: px, y: py, width: 1, height: 1 } });
      return page.evaluate(`(async () => {
        const image = new Image(); image.src = 'data:image/png;base64,${shot.toString('base64')}'; await image.decode();
        const c = document.createElement('canvas').getContext('2d'); c.drawImage(image, 0, 0);
        return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).join();
      })()`);
    };
    expect(await color(x + width / 4, y + height / 2)).toBe('255,0,0');
    expect(await color(x + width - 20, y + height - 20)).not.toBe('255,0,0');
    await page.close();
  });

  test('one layout for a change, none for equal objects', async () => {
    const { page, log } = await native.open('board');
    expect(await layouts(page, 'set({ round: 1 })')).toBe(0);
    expect(await layouts(page, 'set({ settings: { gap: 20 } })')).toBe(1);
    expect(await layouts(page, 'set({ settings: { gap: 20 } })')).toBe(0);
    expect(await layouts(page, `set({ specs: [{ id: 'mail', size: { w: 2, h: 2 } }, { id: 'new' }] })`)).toBe(1);
    expect([await order(page), await span(page, 'mail')]).toEqual(['mail,new', '2x2']);
    expect(await layouts(page, `set({ settings: {}, opened: 'new', sizes: { mail: { w: 1, h: 1 } } })`)).toBe(1);
    expect([await span(page, 'mail'), await page.evaluate('stage.opened')]).toEqual(['1x1', 'new']);
    expect(without(await log())).toEqual([]);
    await page.close();
  });

  test('a tile that changes by itself gives one layout', async () => {
    const { page } = await native.open('alone');
    expect(await layouts(page, 'grow(3)')).toBe(1);
    expect(await page.evaluate('info.items.grower.w')).toBe(3);
    expect(await layouts(page, 'grow(3)')).toBe(0);
    await page.close();
  });

  test('wrong values and repeated ids are reported once', async () => {
    const { page, log } = await native.open('board');
    await set(page, `{ settings: { gap: 'wide', layout: 'spiral' }, specs: [{ id: 'a', size: { w: 0, h: 1 } }] }`);
    await set(page, '{ round: 2 }');
    const lines = without(await log());
    expect(lines).toHaveLength(3);
    expect(lines.join('\n')).toMatch(/gap: "wide"[^]*layout: "spiral"[^]*tile "a" has size/);
    await page.evaluate(`stage.open('nobody')`);
    expect((await log()).at(-1)).toMatch(/^unknown-tile/);
    await page.close();
  });

  test('the arrow keys move and resize, and the result is said', async () => {
    const { page, log } = await native.open('edited');
    await tile(page, 'map').focus();
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => order(page)).toBe('clock,alarm,map,mail,notes,music');
    expect(await inDom(page)).toBe('clock,alarm,map,mail,notes,music');
    expect(without(await log())).toEqual(['order clock,alarm,map,mail,notes,music']);
    await expect.poll(() => said(page)).toBe('map: position 3 of 6');
    expect(await tile(page, 'map').evaluate((el) => el === document.activeElement)).toBe(true);
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(() => said(page)).toBe('map: 3 by 2 cells');
    expect(without(await log()).at(-1)).toBe('sizes {"map":{"w":3,"h":2}}');
    expect(await tile(page, 'map').evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
    await expect(tile(page, 'map').getAttribute('aria-roledescription')).resolves.toBe('tile');
    const hint = await tile(page, 'map').getAttribute('aria-describedby');
    expect(await page.evaluate(`document.getElementById(${JSON.stringify(hint)}).textContent`)).toMatch(/^Arrow keys/);
    await page.close();
  });

  test('accepted and refused changes of order, sizes and the opened tile', async () => {
    const { page, log } = await native.open('held');
    const start = IDS.join();
    await set(page, '{ refuse: true }');
    await tile(page, 'map').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => without(await log())).toEqual(['order clock,alarm,mail,notes,map,music']);
    await expect.poll(() => order(page)).toBe(start);
    expect(await inDom(page)).toBe(start);
    await page.keyboard.press('Shift+ArrowUp');
    await expect.poll(async () => without(await log()).at(-1)).toBe('sizes {"map":{"w":2,"h":1}}');
    await expect.poll(() => span(page, 'map')).toBe('2x2');
    await page.evaluate(`stage.open('map')`);
    await expect.poll(async () => without(await log()).at(-1)).toBe('opened map');
    await expect.poll(() => page.evaluate('stage.opened')).toBe(null);

    await set(page, '{ refuse: false }');
    await page.keyboard.press('Shift+ArrowUp');
    await expect.poll(() => span(page, 'map')).toBe('2x1');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => inDom(page)).toBe('clock,alarm,mail,notes,map,music');
    const lines = without(await log()).length;
    await set(page, '{ sizes: {}, order: ["music", "map"] }');
    expect([await order(page), await span(page, 'map')]).toEqual(['music,map', '2x2']);
    expect(without(await log())).toHaveLength(lines);
    await page.close();
  });

  test('load() reports to a parent that holds the state', async () => {
    const { page, log } = await native.open('held');
    const next = `{ order: ['music', 'clock', 'alarm', 'mail', 'map', 'notes'], sizes: { map: { w: 1, h: 1 } } }`;
    await page.evaluate(`stage.load(${next})`);
    await expect
      .poll(async () => without(await log()))
      .toEqual(['order music,clock,alarm,mail,map,notes', 'sizes {"map":{"w":1,"h":1}}']);
    await expect.poll(() => inDom(page)).toBe('music,clock,alarm,mail,map,notes');
    await page.close();
  });

  test('an opened tile covers the wall, the others leave, Escape closes it', async () => {
    const { page, log } = await native.open('held', MOVES);
    await tile(page, 'notes').focus();
    await set(page, `{ editing: false }`);
    await page.evaluate(`stage.open('map')`);
    await settled(page);
    const wide = (await places(page)).find(([id]) => id === 'map')!;
    const { width, height } = (await page.evaluate('info')) as { width: number; height: number };
    near([wide], [['map', 0, 0, width, height]]);
    const opacity = () => tile(page, 'clock').evaluate((el) => getComputedStyle(el.firstElementChild!).opacity);
    await expect.poll(opacity).toBe('0');
    expect(await tile(page, 'clock').getAttribute('aria-hidden')).toBe('true');
    await expect.poll(() => said(page)).toBe('map: expanded');
    await page.keyboard.press('Escape');
    await settled(page);
    near(await places(page), planned(wallOf('masonry')));
    await expect.poll(opacity).toBe('1');
    expect(without(await log())).toEqual(['opened map', 'opened null']);
    await page.close();
  });

  test('a tile opened before it is there opens when it comes, and closes when it leaves', async () => {
    const { page, log } = await native.open('board');
    await set(page, `{ opened: 'late' }`);
    expect(await page.evaluate('stage.opened')).toBe(null);
    await set(page, `{ specs: [{ id: 'clock' }, { id: 'late' }] }`);
    await expect.poll(() => page.evaluate('stage.opened')).toBe('late');
    expect(without(await log())).toEqual([]);
    await set(page, `{ specs: [{ id: 'clock' }] }`);
    await expect.poll(async () => without(await log())).toEqual(['opened null']);
    await page.close();
  });

  test('a mouse drag reorders: the tile follows, the rest makes room, the order is told once', async () => {
    const { page, log } = await native.open('held', MOVES);
    const [ax, ay] = await middle(page, 'music');
    const [bx, by] = await middle(page, 'mail');
    await page.mouse.move(ax, ay);
    await page.mouse.down();
    expect(await isHeld(page, 'music')).toBe(true);
    await page.mouse.move((ax + bx) / 2, (ay + by) / 2, { steps: 4 });
    await set(page, '{ round: 3 }');
    await expect
      .poll(async () => {
        await page.mouse.move(bx + 2 * Math.random(), by);
        return order(page);
      })
      .not.toBe(IDS.join());
    await expect.poll(async () => Math.abs((await middle(page, 'music'))[0] - bx)).toBeLessThan(6);
    expect(without(await log())).toEqual([]);
    expect(await inDom(page)).toBe(IDS.join());
    await page.mouse.up();
    await expect.poll(async () => without(await log())).toHaveLength(1);
    const told = without(await log())[0]!.slice(6);
    await expect.poll(() => inDom(page)).toBe(told);
    await settled(page);
    near(await places(page), planned(wallOf('masonry'), WIDTH, told.split(',')));
    await page.close();
  });

  test('the grip resizes in whole cells', async () => {
    const { page, log } = await native.open('edited', MOVES);
    await tile(page, 'notes').focus();
    const cell = (await page.evaluate('info.cell + info.gap')) as number;
    const grip = async () => (await page.getByTestId('tile-grip').boundingBox())!;
    const notes = (await tile(page, 'notes').boundingBox())!;
    await expect.poll(async () => (await grip()).x + 18).toBeCloseTo(notes.x + notes.width, 0);
    const box = await grip();
    const [x, y] = [box.x + 18, box.y + 18];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - cell, y + cell, { steps: 6 });
    await expect.poll(() => span(page, 'notes')).toBe('1x2');
    expect(without(await log())).toEqual([]);
    await page.mouse.up();
    await expect.poll(async () => without(await log())).toEqual(['sizes {"notes":{"w":1,"h":2}}']);
    await expect.poll(() => said(page)).toBe('notes: 1 by 2 cells');
    await settled(page);
    expect((await tile(page, 'notes').boundingBox())!.width).toBeCloseTo(cell - 12, 0);
    await page.close();
  });

  test('a touch scrolls, a long touch picks the tile up and keeps the page still', async () => {
    const { page, log } = await native.open('scrolled', MOVES);
    const from = await middle(page, 'music');
    const to = await middle(page, 'mail');
    await touch(page, 'touchstart', from);
    expect(await touch(page, 'touchmove', [from[0], from[1] - 30])).toBe(false);
    await touch(page, 'touchend', [from[0], from[1] - 30]);
    expect(await log()).toEqual([]);
    expect(await page.getByTestId('tile-grip').isVisible()).toBe(true);

    await touch(page, 'touchstart', from);
    await expect.poll(() => isHeld(page, 'music')).toBe(true);
    expect(await log()).toEqual(['scroll false']);
    await expect
      .poll(async () => {
        expect(await touch(page, 'touchmove', [to[0], to[1] + Math.random()])).toBe(true);
        return order(page);
      })
      .not.toBe(IDS.join());
    await touch(page, 'touchend', to);
    const told = await order(page);
    expect(without(await log())).toEqual(['scroll false', 'scroll true', `order ${told}`]);
    await settled(page);
    expect(await isHeld(page, 'music')).toBe(false);
    await page.close();
  });

  test('a finger that has moved away does not pick the tile up later', async () => {
    const { page, log } = await native.open('scrolled', MOVES);
    const from = await middle(page, 'music');
    await page.clock.install();
    await page.clock.pauseAt(Date.now() + 1000);
    await touch(page, 'touchstart', from);
    await touch(page, 'touchmove', [from[0], from[1] - 12]);
    await page.clock.runFor(1000);
    expect(await isHeld(page, 'music')).toBe(false);
    await touch(page, 'touchend', [from[0], from[1] - 12]);
    await touch(page, 'touchstart', from);
    await page.clock.runFor(1000);
    expect(await isHeld(page, 'music')).toBe(true);
    expect(await log()).toEqual(['scroll false']);
    await page.close();
  });

  test('a wall that goes away during a drag gives the scrolling back', async () => {
    const { page, log } = await native.open('scrolled', MOVES);
    await touch(page, 'touchstart', await middle(page, 'music'));
    await expect.poll(() => isHeld(page, 'music')).toBe(true);
    await page.evaluate('unmount()');
    expect(await log()).toEqual(['scroll false', 'scroll true']);
    await page.close();
  });

  test('a short touch only chooses the tile, a cancelled one lets go', async () => {
    const { page, log } = await native.open('edited', MOVES);
    const at = await middle(page, 'notes');
    await touch(page, 'touchstart', at);
    await touch(page, 'touchend', at);
    const { x } = (await page.getByTestId('tile-grip').boundingBox())!;
    const notes = (await tile(page, 'notes').boundingBox())!;
    expect(x + 18).toBeCloseTo(notes.x + notes.width, 0);
    await touch(page, 'touchstart', at);
    await expect.poll(() => isHeld(page, 'notes')).toBe(true);
    await touch(page, 'touchmove', [at[0] + 20, at[1] + 5]);
    await touch(page, 'touchcancel', at);
    await settled(page);
    near(await places(page), planned(wallOf('masonry')));
    expect(without(await log())).toEqual([]);
    await page.close();
  });

  test('a new width: tiles ride along, and over a break they travel', async () => {
    const { page } = await native.open('board', { ...MOVES, width: 700 });
    await set(page, '{ width: 340 }');
    await expect.poll(() => page.evaluate('info.width')).toBe(340);
    near(await places(page), planned(wallOf('masonry'), 340));
    await set(page, '{ width: 600 }');
    await expect.poll(() => page.evaluate('info.cols')).toBe(6);
    await settled(page);
    near(await places(page), planned(wallOf('masonry'), 600));
    await page.close();
  });

  test('from right to left the places and the arrow keys stay as on the web wall', async () => {
    const { page } = await native.open('edited', { dir: 'rtl' });
    near(await places(page), planned(wallOf('masonry')));
    await tile(page, 'map').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => order(page)).toBe('clock,alarm,mail,notes,map,music');
    await page.close();
  });

  test('a rail scrolls inside its own box', async () => {
    const { page } = await native.open('board');
    await set(page, `{ settings: { layout: 'rail', cell: 90, rows: 2 } }`);
    await expect.poll(() => page.evaluate('info.rows')).toBe(2);
    near(await places(page), planned({ ...wallOf('masonry'), layout: 'rail', cell: 90, rows: 2 }));
    const [scroll, client] = (await page.evaluate(
      `[stage.element.firstElementChild.scrollWidth, stage.element.firstElementChild.clientWidth]`,
    )) as [number, number];
    expect(client).toBe(WIDTH);
    expect(scroll).toBeGreaterThan(client);
    await page.close();
  });

  test('a tile with onPress is a button until the wall is edited', async () => {
    const { page, log } = await native.open('pressing');
    const button = page.getByRole('button', { name: 'Add an alarm' });
    await button.click();
    await page.getByRole('button', { name: 'Inside' }).click();
    await page.keyboard.press('Tab');
    await button.focus();
    await page.keyboard.press('Enter');
    expect(await log()).toEqual(['press', 'inside', 'press']);
    await set(page, '{ editing: true }');
    const [x, y] = await middle(page, 'still');
    await page.mouse.click(x, y);
    await tile(page, 'add').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => said(page)).toBe('Alarm: position 2 of 2');
    expect(await log()).toEqual(['press', 'inside', 'press']);
    await page.close();
  });

  test('a tile leans to the pointer and straightens when it leaves', async () => {
    const { page } = await native.open('board', MOVES);
    await set(page, '{ settings: { tilt: 6 } }');
    const [x, y] = await middle(page, 'map');
    await page.mouse.move(x, y);
    await page.mouse.move(x + 30, y + 20);
    const transform = () => tile(page, 'map').evaluate((el) => (el as HTMLElement).style.transform);
    await expect.poll(transform).toContain('rotateY');
    await page.mouse.move(x, 780);
    await expect.poll(transform).not.toContain('rotate');
    await page.close();
  });

  test('with reduced motion tiles are at their places at once', async () => {
    const { page } = await native.open('edited');
    await tile(page, 'map').focus();
    await page.keyboard.press('ArrowLeft');
    near(await places(page), planned(wallOf('masonry'), WIDTH, ['clock', 'alarm', 'map', 'mail', 'notes', 'music']));
    await page.close();
  });

  test('the frame loop runs only in motion and stops when the wall is unmounted', async () => {
    const { page, problems } = await native.open('board', MOVES);
    await page.evaluate(`(() => {
      const ask = window.requestAnimationFrame.bind(window);
      window.asked = 0;
      window.requestAnimationFrame = (run) => { asked++; return ask(run); };
      window.wait = (n) => new Promise((done) => { const tick = () => (n-- ? ask(tick) : done()); tick(); });
    })()`);
    await page.evaluate('wait(5)');
    expect(await page.evaluate('asked')).toBe(0);
    await page.evaluate(`set({ settings: { gap: 30 } }); wait(5)`);
    expect(await page.evaluate('asked')).toBeGreaterThan(2);
    await settled(page);
    const still = await page.evaluate('asked');
    await page.evaluate('wait(5)');
    expect(await page.evaluate('asked')).toBe(still);
    await page.evaluate(`set({ settings: { gap: 4 } }); wait(2)`);
    await page.evaluate('window.waited = stage.settled(); unmount(); window.after = asked; wait(5)');
    expect(await page.evaluate('[asked - after, stage]')).toEqual([0, null]);
    await page.evaluate('waited');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('30 tiles move without a React render of a tile for each frame', async () => {
    const { page, problems } = await native.open('many', { ...MOVES, width: 860, height: 1400 });
    const cost = (await page.evaluate(`(async () => {
      const ask = window.requestAnimationFrame.bind(window);
      const times = [];
      window.requestAnimationFrame = (run) => ask((now) => { const from = performance.now(); run(now); if (step(run)) times.push(performance.now() - from); });
      let nodes = 0;
      const seen = new MutationObserver((all) => { nodes += all.filter((one) => one.type === 'childList').length; });
      const paths = new Set();
      const step = run => String(run).includes('step(motion');
      const read = () => stage.element.querySelector('[data-testid="tile-t9"] path').getAttribute('d');
      seen.observe(stage.element, { subtree: true, childList: true });
      set({ settings: { gap: 30, cols: 6 } });
      nodes = 0;
      const before = layouts;
      const rest = stage.settled();
      let on = true;
      rest.then(() => { on = false; });
      while (on) { paths.add(read()); await new Promise((done) => ask(done)); }
      times.sort((a, b) => a - b);
      return { frames: times.length, median: times[times.length >> 1], p95: times[Math.floor(times.length * .95)], paths: paths.size, nodes, layouts: layouts - before };
    })()`)) as { frames: number; median: number; p95: number; paths: number; nodes: number; layouts: number };
    if (process.env['TILES_KIT_COST']) process.stderr.write(`${name} ${JSON.stringify(cost)}\n`);
    expect(cost.frames).toBeGreaterThan(5);
    expect(cost.paths).toBeGreaterThan(3);
    expect([cost.nodes, cost.layouts]).toEqual([0, 0]);
    expect(cost.median).toBeLessThan(16);
    expect(problems).toEqual([]);
    await page.close();
  });

  test.each(['masonry', 'porcelain', 'flaps'])(
    'a moving tile renders React for a change of its look, not for a frame: %s',
    async (theme) => {
      const { page } = await native.open('counted', { ...MOVES, theme, width: 860, height: 1400 });
      const { frames, renders } = (await page.evaluate(`(async () => {
        const places = new Set();
        const one = document.querySelector('[data-testid="tile-t9"]');
        set({ settings: { gap: 30, cols: 6 } });
        const before = renders.wall;
        let on = true;
        stage.settled().then(() => { on = false; });
        while (on) { places.add(one.style.transform); await new Promise(requestAnimationFrame); }
        await new Promise(requestAnimationFrame);
        return { frames: places.size, renders: renders.wall - before };
      })()`)) as { frames: number; renders: number };
      expect(frames).toBeGreaterThan(8);
      const looks = Object.values(resolveTheme(presets[theme as ThemeName]).tones).map((tone) => tone.tile.moving);
      if (looks.every(({ body, rim, shadow }) => !body && !rim && !shadow)) expect(renders).toBe(0);
      else {
        expect(renders).toBeGreaterThan(0);
        expect(renders).toBeLessThan(frames / 2);
      }
      await page.close();
    },
  );

  const fillsOf = (page: Page, id: string) =>
    tile(page, id).evaluate((el) =>
      [...el.querySelectorAll('svg path')].map((one) => [one.getAttribute('fill')!, one.getAttribute('transform')]),
    );
  const drops = async (page: Page, id: string) =>
    (await fillsOf(page, id)).flatMap(([, move]) => (move && move !== 'translate(0 0)' ? [move] : []));

  test('a tile takes the look of motion while it is held, and its own look after', async () => {
    const { page } = await native.open('edited', { ...MOVES, theme: 'porcelain' });
    const still = await drops(page, 'music');
    expect(still).not.toEqual(['translate(5 7)']);
    const [x, y] = await middle(page, 'music');
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 30, y - 30, { steps: 5 });
    await expect.poll(() => drops(page, 'music')).toEqual(['translate(5 7)']);
    const drawn = await tile(page, 'music').evaluate(
      (el) => [...el.querySelectorAll('svg path')].filter((one) => one.getAttribute('d') === 'M0 0').length,
    );
    expect(drawn).toBe(0);
    await page.mouse.up();
    await settled(page);
    await expect.poll(() => drops(page, 'music')).toEqual(still);
    await page.close();
  });

  test('a rim that the theme takes away in motion comes back', async () => {
    const { page } = await native.open('edited', { ...MOVES, theme: 'flaps' });
    const count = async () => (await fillsOf(page, 'music')).length;
    const still = await count();
    const [x, y] = await middle(page, 'music');
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 30, y - 30, { steps: 5 });
    await expect.poll(count).toBeLessThan(still);
    await page.mouse.up();
    await settled(page);
    await expect.poll(count).toBe(still);
    await page.close();
  });

  test('a guest and a tile without a tone are drawn by their own part of the theme', async () => {
    const { page } = await native.open('board', { theme: 'silicone' });
    const looks = themeValues(presets.silicone, 'light');
    await set(page, `{ tile: { tone: 'a' } }`);
    const wanted = ({ shadow, ink }: Skin) =>
      new Set(shadowRings(shadow, looks.inputs, ink, 1).map(({ dx, dy }) => `translate(${dx} ${dy})`));
    const cast = async (id: string) => new Set((await fillsOf(page, id)).flatMap(([, move]) => (move ? [move] : [])));
    expect(await cast('clock')).toEqual(wanted(looks.tones.a));
    expect(await cast('alarm')).toEqual(wanted(looks.guests.a));
    expect(wanted(looks.tones.a)).not.toEqual(wanted(looks.guests.a));
    await page.close();

    const own = await native.open('shaded');
    await set(own.page, '{ tile: { tone: undefined } }');
    const colors = async (id: string) => (await fillsOf(own.page, id)).map(([fill]) => fill);
    expect(await colors('clock')).toContain('rgba(17, 34, 51, 1)');
    expect(await colors('alarm')).toContain('rgba(68, 85, 102, 1)');
    await own.page.close();
  });

  test('the shadow of the wall lies under every tile and follows the motion', async () => {
    const { page } = await native.open('shaded', MOVES);
    const shades = () =>
      page.evaluate(
        `[...stage.element.querySelectorAll('svg path')].filter((one) => ['rgba(18, 52, 86, 1)', 'rgba(101, 67, 33, 1)'].includes(one.getAttribute('fill'))).map((one) => one.getAttribute('transform') + (one.getAttribute('d') === 'M0 0' ? ' empty' : ''))`,
      );
    const all = (move: string) => BOARD.map(() => move);
    expect(await shades()).toEqual(all('translate(0 9)'));
    const under = await page.evaluate(`(() => {
      const shade = [...stage.element.querySelectorAll('svg path')].find((one) => one.getAttribute('fill') === 'rgba(18, 52, 86, 1)');
      let host = shade;
      while (!host.style.zIndex) host = host.parentElement;
      const near = host.nextElementSibling;
      return [host.style.zIndex, host.style.transform === near.style.transform, near.dataset.testid.startsWith('tile-')];
    })()`);
    expect(under).toEqual(['-1', true, true]);
    await set(page, '{ settings: { gap: 40 } }');
    await expect.poll(shades).toEqual(all('translate(0 3)'));
    await settled(page);
    await expect.poll(shades).toEqual(all('translate(0 9)'));
    await page.close();
  });

  test('a centred wall changes its width, and its tiles start from where they were seen', async () => {
    const { page } = await native.open('centred', { ...MOVES, width: 960 });
    const left = `document.querySelector('[data-testid="tile-clock"]').getBoundingClientRect().left`;
    const [before, first] = (await page.evaluate(`(async () => {
      await stage.settled();
      const before = ${left};
      set({ width: 400 });
      while (Math.abs(stage.element.getBoundingClientRect().width - 400) > 1 || !document.querySelector('[data-testid="tile-clock"]')) await null;
      await new Promise((done) => new ResizeObserver(done).observe(stage.element));
      await null;
      return [before, ${left}];
    })()`)) as [number, number];
    await settled(page);
    const last = (await page.evaluate(left)) as number;
    expect(last - before).toBeCloseTo(100, 0);
    expect(Math.abs(first - before)).toBeLessThan(40);
    await page.close();
  });

  test('materials have their own body, and the marked tile a thick line', async () => {
    const { page } = await native.open('materials');
    const fills = (id: string) =>
      tile(page, id).evaluate((el) => [...el.querySelectorAll('svg path')].map((p) => p.getAttribute('fill')));
    expect(await fills('frost')).toContain('rgba(255, 255, 255, 0.58)');
    expect((await fills('line')).length).toBe(1);
    const behind = await tile(page, 'glass').evaluate((el) =>
      [...el.querySelectorAll('div')].some((one) => getComputedStyle(one).backdropFilter.includes('blur')),
    );
    expect(behind).toBe(true);
    await page.close();
  });
});

describe.runIf(BROWSERS.includes('chromium'))('every theme', () => {
  const stage = useStage('chromium', './wall.scene.tsx');
  test.concurrent.each(PRESETS)('%s %s draws every tile, and its text can be read', async (theme, mode) => {
    const { page, problems } = await stage.open('board', { theme, mode, width: 640 });
    await set(page, '{ width: 600 }');
    const empty = await page.evaluate(
      `[...document.querySelectorAll('[data-testid^="tile-"] svg path[d="M0 0"]')].length`,
    );
    if (resolveTheme(presets[theme as ThemeName], mode).wall.ring > 0) expect(empty).toBe(0);
    expect(await lowContrast(page)).toEqual([]);
    expect(problems).toEqual([]);
    await page.close();
  });
});

describe.runIf(BROWSERS.includes('chromium'))('a finger on the wall', () => {
  const stage = useStage('chromium', './wall.scene.tsx');
  test('a quick swipe scrolls the page, a held tile does not', async () => {
    const { page } = await stage.open('scrolled', { context: { hasTouch: true, reducedMotion: 'no-preference' } });
    const cdp = await page.context().newCDPSession(page);
    const finger = (type: string, at?: readonly [number, number]) =>
      cdp.send('Input.dispatchTouchEvent', {
        type: type as 'touchStart',
        touchPoints: at ? [{ x: at[0], y: at[1] }] : [],
      });
    const top = () => page.getByTestId('scroller').evaluate((el) => el.scrollTop);
    const [x, y] = await middle(page, 'map');
    await page.evaluate(`window.ended = new Promise((done) => {
      document.querySelector('[data-testid="scroller"]').addEventListener('scrollend', done, { once: true });
    }).then(() => true); 0`);
    await finger('touchStart', [x, y]);
    for (let i = 1; i <= 8; i++) await finger('touchMove', [x, y - i * 12]);
    await finger('touchEnd');
    expect(await page.evaluate('ended')).toBe(true);
    expect(await top()).toBeGreaterThan(30);
    expect(await order(page)).toBe(IDS.join());
    await page.getByTestId('scroller').evaluate((el) => {
      el.scrollTop = 0;
    });
    await expect.poll(top).toBe(0);
    await expect.poll(async () => (await middle(page, 'map'))[1]).toBe(y);

    await finger('touchStart', [x, y]);
    await expect.poll(() => isHeld(page, 'map')).toBe(true);
    const [, up] = await middle(page, 'clock');
    for (let i = 1; i <= 12; i++) await finger('touchMove', [x, y + ((up - y) * i) / 12]);
    await expect
      .poll(async () => {
        await finger('touchMove', [x + 2 * Math.random(), up]);
        return order(page);
      })
      .not.toBe(IDS.join());
    expect(await top()).toBe(0);
    await finger('touchEnd');
    await settled(page);
    expect(await isHeld(page, 'map')).toBe(false);
    await page.close();
  });
});
