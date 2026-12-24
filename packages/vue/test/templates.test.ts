import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { bundleTemplates, load, press, render } from './harness';
import { TEMPLATES } from './templates';

const WATCH = `(() => {
  const live = new Set();
  const { addEventListener: add, removeEventListener: remove } = EventTarget.prototype;
  const isOuter = (target) => target === document || target === window || target === document.body;
  EventTarget.prototype.addEventListener = function (type, run, options) {
    const { signal, once } = typeof options === 'object' && options ? options : {};
    const isDriver = new Error().stack.includes('InjectedScript');
    if (isOuter(this ?? window) && !once && !isDriver) live.add({ target: this ?? window, type, run, signal });
    return add.call(this, type, run, options);
  };
  EventTarget.prototype.removeEventListener = function (type, run, options) {
    for (const one of live) if (one.target === (this ?? window) && one.type === type && one.run === run) live.delete(one);
    return remove.call(this, type, run, options);
  };
  window.heard = () => [...live].filter(({ signal }) => !signal?.aborted).map(({ type }) => type);
})();`;

let script = '';
beforeAll(async () => {
  script = await bundleTemplates('./templates.client.ts');
}, 60000);

describe.each(BROWSERS)('compiled templates in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const open = async (story: string) => {
    const opened = await load(browser, WATCH + script, await render(TEMPLATES[story]!), { data: { story } });
    await expect.poll(() => opened.page.evaluate('typeof window.unmount')).toBe('function');
    return opened;
  };
  const dom = (page: Page) =>
    page.evaluate(`[...document.querySelectorAll('[data-wall]>[data-tile]')].map((e) => e.dataset.tile).join()`);
  const change = (page: Page, run: string) => page.evaluate(`(async () => { ${run}; await tick(); })()`);

  test('v-show hides every root of a component and shows it again', async () => {
    const { page, problems } = await open('hidden');
    const parts = page.locator('.part');
    const visible = () => page.locator('.part:visible, output:visible, [data-part="count"]:visible').count();
    const all = await visible();
    expect(await parts.count()).toBe(9);
    expect(all).toBe(11);
    await change(page, 'toggle()');
    expect([await visible(), await page.locator('[data-part="empty"]').isVisible()]).toEqual([0, false]);
    await change(page, 'toggle()');
    expect([await visible(), await page.locator('[data-part="empty"]').isVisible()]).toEqual([all, true]);
    expect(await page.getByLabel('Plain').getAttribute('style')).toContain('color: red');
    await press(page, 'Card');
    expect(await page.getByText('text', { exact: true }).isVisible()).toBe(true);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a wall with v-model keeps order, sizes and the opened tile in the state', async () => {
    const { page, problems, log } = await open('walls');
    const state = async () => JSON.parse((await page.locator('#state').textContent())!) as unknown[];
    const wall = page.locator('[data-wall]');
    expect([await wall.getAttribute('class'), await wall.getAttribute('title')]).toEqual(['mine', 'Rooms']);
    expect(await page.locator('[data-tile="map"]').getAttribute('data-kept')).toBe('map');
    await page.locator('[data-tile="clock"]').click();
    expect(await log()).toEqual(['pointerdown']);
    await page.locator('[data-tile="clock"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(state).toEqual([['mail', 'clock', 'map'], {}, null]);
    expect(await dom(page)).toBe('mail,clock,map');
    expect(await page.evaluate('document.activeElement.dataset.tile')).toBe('clock');
    await page.keyboard.press('Shift+ArrowRight');
    await expect.poll(state).toEqual([['mail', 'clock', 'map'], { clock: { w: 3, h: 1 } }, null]);
    await page.evaluate(`open('map')`);
    await expect.poll(async () => (await state())[2]).toBe('map');
    await change(page, 'state.opened = null');
    await expect.poll(() => page.evaluate('wallOpened()')).toBe(null);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a wall follows data changed in place, once for each change', async () => {
    const { page, problems } = await open('walls');
    const span = (id: string) => page.evaluate(`info.items.${id}.w + 'x' + info.items.${id}.h`);
    const layouts = (run: string) =>
      page.evaluate(`(async () => {
        const frames = async (n) => { while (n--) await new Promise(requestAnimationFrame); };
        await frames(3); const before = layouts; ${run}; await frames(4); return layouts - before; })()`);
    expect(await span('clock')).toBe('2x1');
    expect(await layouts(`state.order.push('new')`)).toBe(1);
    expect(await dom(page)).toBe('clock,mail,map,new');
    expect(await layouts('state.sizes.mail = { w: 2, h: 2 }')).toBe(1);
    expect(await span('mail')).toBe('2x2');
    expect(await layouts('state.sizes.mail.h = 1')).toBe(1);
    expect(await span('mail')).toBe('2x1');
    expect(await layouts('state.base.clock.w = 3; state.gap = 20')).toBe(1);
    expect(await span('clock')).toBe('3x1');
    expect(await layouts('state.base.clock.upTo = { 4: { w: 1, h: 2 } }')).toBe(1);
    expect(await span('clock')).toBe('1x2');
    expect(await layouts(`state.word = 'again'`)).toBe(0);
    expect(await layouts('state.order.splice(1, 2)')).toBe(1);
    expect(await dom(page)).toBe('clock,new');
    const place = () => page.locator('[data-tile="new"]').evaluate((el) => (el as HTMLElement).style.transform);
    const before = await place();
    expect(before).toContain('translate');
    await change(page, 'state.tinted = false');
    expect(await place()).toBe(before);
    expect(await page.locator('[data-tile="new"]').evaluate((el) => (el as HTMLElement).style.color)).toBe('');
    expect(await layouts('state.doubled = true')).toBe(1);
    expect(await dom(page)).toBe('xclock,xnew,clock,new');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('tiles from several loops survive a move by the wall', async () => {
    const { page, problems, log } = await open('mixed');
    expect(await dom(page)).toBe('first,a,b,middle,c,d');
    await page.locator('[data-tile="d"]').focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
    await expect.poll(async () => (await log()).length).toBe(4);
    await page.locator('[data-tile="a"]').focus();
    await page.keyboard.press('End');
    const moved = (await dom(page)) as string;
    expect(moved).not.toBe('first,a,b,middle,c,d');
    await change(page, 'state.many = false');
    expect(await dom(page)).toBe(
      moved
        .split(',')
        .filter((id) => id !== 'a' && id !== 'b')
        .join(),
    );
    await change(page, `state.middle = false; state.right.push('e')`);
    expect(((await dom(page)) as string).split(',').sort()).toEqual(['c', 'd', 'e', 'first']);
    await change(page, 'state.many = true; state.right.shift()');
    expect(((await dom(page)) as string).split(',').sort()).toEqual(['a', 'b', 'd', 'e', 'first']);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('tiles of a component inside the wall keep the focus when they follow the reported order', async () => {
    const { page, problems } = await open('nested');
    await page.waitForSelector('[data-wall][data-ready]');
    for (const id of ['a', 'b', 'c']) {
      await page.locator(`[data-tile="${id}"]`).focus();
      for (const key of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'ArrowRight']) {
        await page.keyboard.press(key);
        await change(page, '');
        expect([key, await page.evaluate('document.activeElement.dataset.tile')]).toEqual([key, id]);
        expect(await dom(page)).toBe(await page.evaluate('state.ids.join()'));
      }
    }
    expect(problems).toEqual([]);
    await page.close();
  });

  test('v-model works on every control', async () => {
    const { page, problems, log } = await open('form');
    const read = (key: string) => page.evaluate(`read()['${key}']`);
    const box = (label: string) => page.getByRole('textbox', { name: label, exact: true });
    await box('Name').fill('Bob');
    expect([await read('name'), await log()]).toEqual(['Bob', ['input']]);
    await box('Lazy').fill('fast');
    expect([await read('lazy'), await box('Lazy').inputValue()]).toEqual(['slow', 'fast']);
    await box('Lazy').blur();
    expect(await read('lazy')).toBe('fast');
    await box('Age').fill('8.');
    expect([await read('age'), await box('Age').inputValue()]).toEqual([8, '8.']);
    await box('Trimmed').fill(' y ');
    expect([await read('trimmed'), await box('Trimmed').inputValue()]).toEqual(['y', ' y ']);
    await box('Trimmed').blur();
    expect(await box('Trimmed').inputValue()).toBe('y');
    await box('Own').fill('typed');
    await change(page, 'again()');
    expect(await box('Own').inputValue()).toBe('typed');
    await box('Note').fill('longer');
    expect(await read('note')).toBe('longer');
    expect(await page.locator('[data-part="count"]').textContent()).toBe('6 characters');

    const room = page.getByRole('combobox', { name: 'Room' });
    expect(await room.inputValue()).toBe('2');
    await room.selectOption('3');
    expect(await read('room')).toBe(3);
    await room.selectOption('attic');
    expect(await read('room')).toBe('attic');
    await page.getByRole('listbox', { name: 'Rooms' }).selectOption(['a', 'c']);
    expect(await read('rooms')).toEqual(['a', 'c']);

    const level = page.getByRole('slider', { name: 'Level' });
    const track = (await level.boundingBox())!;
    await page.mouse.move(track.x + track.width / 2, track.y + track.height / 2);
    await page.mouse.down();
    await page.mouse.move(track.x + track.width - 2, track.y + track.height / 2, { steps: 4 });
    await page.mouse.up();
    expect(await read('level')).toBe(100);
    expect(await page.locator('output').first().textContent()).toBe('100');
    expect((await log()).at(-1)).toBe('change');
    await page.getByLabel('To', { exact: true }).press('Home');
    expect(await read('pay')).toEqual([20, 30]);
    await change(page, 'form.pay[0] = 5');
    expect(await page.getByLabel('From', { exact: true }).inputValue()).toBe('5');
    await page.getByLabel('Increase').click();
    expect(await read('guests')).toBe(3);
    await page.getByRole('searchbox').press('Escape');
    expect([await read('query'), (await log()).at(-1)]).toEqual(['', 'clear']);
    await page.getByLabel('5 of 5').click();
    expect(await read('stars')).toBe(5);
    await box('Skills').fill('Go');
    await box('Skills').press('Enter');
    await expect.poll(() => read('skills')).toEqual(['Vue', 'Go']);
    await change(page, `form.skills.push('Rust')`);
    expect(await page.locator('[data-tk="tags"]').textContent()).toContain('Rust');

    await page.getByText('All', { exact: true }).click();
    expect(await read('all')).toBe(true);
    expect(await page.getByRole('checkbox', { name: /^Task/ }).isChecked()).toBe(true);
    await page.getByRole('checkbox', { name: /^Task/ }).focus();
    await page.keyboard.press('Space');
    expect(await read('all')).toBe(false);
    await page.getByText('milk').click();
    expect(await read('picked')).toEqual(['tea', 'milk']);
    await page.getByText('tea').click();
    expect(await read('picked')).toEqual(['milk']);
    await page.getByText('wide').click();
    expect(await read('seam')).toBe('wide');
    await change(page, `form.seam = 'thin'`);
    expect(await page.getByRole('radio', { name: 'thin' }).isChecked()).toBe(true);
    await page.getByRole('switch').click();
    expect(await read('snap')).toBe(false);
    await box('Name').press('Enter');
    expect((await log()).at(-1)).toBe('submit');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a value the parent keeps comes back', async () => {
    const { page, problems, log } = await open('kept');
    await page.getByLabel('Name').pressSequentially('x');
    await page.getByLabel('Note').pressSequentially('x');
    await page.getByLabel('Room').selectOption('a');
    await page.getByLabel('Level').press('End');
    await page.getByText('All').click();
    await page.getByText('wide').click();
    await page.getByText('Snap').click();
    await page.getByRole('tab', { name: 'tab y' }).click();
    expect(await log()).toEqual(['true']);
    expect(
      await Promise.all(['Name', 'Note', 'Room', 'Level'].map((one) => page.getByLabel(one).inputValue())),
    ).toEqual(['Ann', 'note', 'b', '20']);
    expect(await page.getByRole('checkbox').isChecked()).toBe(false);
    expect(await page.getByRole('radio', { name: 'thin' }).isChecked()).toBe(true);
    expect(await page.getByRole('switch').isChecked()).toBe(true);
    expect(await page.getByRole('tab', { name: 'tab x' }).getAttribute('aria-selected')).toBe('true');
    expect(await page.locator('[data-part="panel"]').allTextContents()).toEqual(['panel x', 'why']);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('widgets are kept through changes and leave no listener behind', async () => {
    const { page, problems, log } = await open('charts');
    expect(await page.evaluate('parts()')).toEqual(['input', true]);
    await page.evaluate(
      `window.kept = [...document.querySelectorAll('figure [data-part="plot"], [data-tk="field"], dialog')]`,
    );
    await change(page, `state.data.push({ label: 'Wed', value: 3 })`);
    expect(await page.locator('[data-tk="bars"] [data-part="bar"]').count()).toBe(3);
    await page.locator('[data-tk="bars"] [data-part="hit"]').nth(2).click();
    expect(await log()).toEqual(['Wed']);
    await page.locator('[data-tk="donut"] [data-part="hit"]').nth(1).click();
    expect(await page.evaluate('state.picked')).toBe(1);
    expect(await page.locator('[data-tk="donut"] figcaption').textContent()).toBe('Shares');
    await page.evaluate('notes()');
    expect(await page.locator('[data-tk="notification"]').count()).toBe(1);
    await change(page, 'state.round = 1');
    await press(page, 'More');
    await page.getByRole('menuitem', { name: 'One' }).click();
    await page.getByRole('button', { name: 'Tip' }).hover();
    await expect.poll(() => page.getByRole('tooltip').isVisible()).toBe(true);
    await page.getByText('Fold').click();
    await expect.poll(() => page.evaluate('state.more')).toBe(true);
    await change(page, 'state.open = true');
    await page.locator('dialog form [data-part="close"]').click();
    await expect.poll(() => page.evaluate('state.open')).toBe(false);
    await change(page, 'state.open = true');
    expect(await page.evaluate('kept.every((el) => el.isConnected)')).toBe(true);
    expect(await page.evaluate('heard().length > 0')).toBe(true);
    await change(page, 'state.shown = false');
    expect(await page.locator('[data-tk]').count()).toBe(0);
    await expect.poll(() => page.evaluate('heard()')).toEqual([]);
    expect(await page.evaluate('document.adoptedStyleSheets.length')).toBe(0);
    await change(page, 'state.open = false; state.shown = true');
    await page.waitForSelector('[data-wall][data-ready]');
    await page.evaluate('unmount()');
    await expect.poll(() => page.evaluate('heard()')).toEqual([]);
    expect(problems).toEqual([]);
    await page.close();
  });
});
