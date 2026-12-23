import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch, styles } from '../../components/test/browser.helpers';
import { bundle } from './harness';

const TILE = (id: string) => `<div data-tile="${id}" data-w="1" data-h="1"><div data-in>${id}</div></div>`;
const PANEL = (id: string) => `<div data-part="panel" id="u-${id}">${id}</div>`;
const TAB = (id: string) => `<button type="button" data-part="tab" aria-controls="u-${id}">${id}</button>`;

const HTML = {
  wall: `<div data-wall id="el">${['a', 'b', 'c'].map(TILE).join('')}</div>`,
  dialog: `<dialog id="el" data-tk="dialog"><form method="dialog" data-part="panel"><button>ok</button></form></dialog>`,
  float: `<button id="go" popovertarget="el">go</button><div id="el" popover="auto" role="group" data-tk="popover"><div data-part="panel">x</div></div>`,
  tabs: `<div id="el" data-tk="tabs"><div data-part="list" aria-label="t">${TAB('a')}${TAB('b')}</div>${PANEL('a')}${PANEL('b')}</div>`,
  tags: `<div id="el" data-tk="tags" data-part="box"><input type="text" data-tk="input" aria-label="t"></div>`,
  field: `<form><div id="el" data-tk="field"><label>Name</label><input id="name" data-tk="input"><p data-part="error"></p></div><button>send</button></form>`,
  disclosure: `<details id="el" data-tk="disclosure"><summary>s</summary>x</details>`,
  notify: `<div data-theme="masonry"><span id="el" hidden></span></div>`,
};

const START = `
  window.el = document.getElementById('el');
  window.log = [];
  window.turn = 0;
  window.frame = () => new Promise(requestAnimationFrame);
  window.keep = false;
  window.input = {};
  window.start = (make) => {
    window.control = make(() => input, () => { turn++; queueMicrotask(() => control.sync === undefined || draw()); });
  };
  window.draw = () => control.mount ? control.sync(turn) : control.sync(el, turn);
  window.change = (patch) => { Object.assign(input, patch); draw(); };
  window.hear = (name, key) => (value) => { log.push(name + ' ' + JSON.stringify(value)); if (keep) input[key] = value; };
`;

let script = '';
beforeAll(async () => {
  script = await bundle(new URL('./controls.entry.ts', import.meta.url), {}, 'B');
}, 60000);

describe.each(BROWSERS)('controls in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const open = async (html: string, code: string): Promise<Page> => {
    const page = await browser.newPage({ viewport: { width: 800, height: 800 }, reducedMotion: 'reduce' });
    await page.setContent(`<!doctype html><html lang="en"><title>t</title><style>${styles()}</style>${html}</html>`);
    await page.addScriptTag({ content: script + START });
    await page.evaluate(code);
    return page;
  };
  const log = (page: Page) => page.evaluate('log.splice(0)');
  const ids = `[...el.querySelectorAll('[data-tile]')].map((one) => one.dataset.tile).join('')`;

  test('a wall asks for a new order and returns to the given one when it is refused', async () => {
    const page = await open(
      HTML.wall,
      `input = { settings: { cols: 3 }, order: ['a', 'b', 'c'], opened: null, editing: true };
       input.onOrderChange = hear('order', 'order'); input.onOpenedChange = hear('open', 'opened');
       start(B.createWallControl); control.mount(el); draw();`,
    );
    await page.waitForSelector('[data-wall][data-ready]');
    expect(await page.evaluate('control.api.save().order')).toEqual(['a', 'b', 'c']);
    await page.evaluate(`control.api.open('b')`);
    await expect.poll(() => page.evaluate('control.api.opened')).toBe(null);
    expect(await log(page)).toContain('open "b"');
    await page.evaluate(`keep = true; control.api.open('b')`);
    await expect.poll(() => page.evaluate('turn')).toBeGreaterThan(1);
    expect(await page.evaluate('control.api.opened')).toBe('b');
    await page.evaluate(`change({ order: ['c', 'a', 'b'], opened: null })`);
    expect(await page.evaluate('control.api.save().order')).toEqual(['c', 'a', 'b']);
    await page.close();
  });

  test('a wall notices settings changed in place, new tiles, and leaves the page as it was', async () => {
    const page = await open(
      HTML.wall,
      `input = { settings: { cols: 3, breaks: { 100: 2 } }, mutable: true };
       start(B.createWallControl); control.mount(el); draw();`,
    );
    await page.waitForSelector('[data-wall][data-ready]');
    const cols = () => page.evaluate('control.api.info().cols');
    const before = await cols();
    await page.evaluate('input.settings.cols = 5; delete input.settings.breaks; draw()');
    await expect.poll(cols).toBe(5);
    expect(before).not.toBe(5);
    await page.evaluate(`control.registry.add('a', { size: { w: 3, h: 1 } })`);
    await expect.poll(() => page.evaluate(`control.api.info().items.a.w`)).toBe(3);
    await page.evaluate('control.destroy()');
    expect(await page.evaluate(`[control.api, el.hasAttribute('data-ready'), ${ids}]`)).toEqual([null, false, 'abc']);
    await page.evaluate('control.mount(el); draw()');
    await page.waitForSelector('[data-wall][data-ready]');
    await page.close();
  });

  test('a dialog follows open and opens again when closing is refused', async () => {
    const page = await open(
      HTML.dialog,
      `input = { open: true, onClose: (value) => { log.push('close'); if (keep) input.open = false; } };
       start(B.createDialogControl); draw();`,
    );
    const isOpen = () => page.evaluate('el.open');
    expect(await isOpen()).toBe(true);
    await page.keyboard.press('Escape');
    await expect.poll(() => page.evaluate('log.length')).toBe(1);
    await expect.poll(isOpen).toBe(true);
    await page.evaluate('keep = true; control.close()');
    await expect.poll(() => page.evaluate('input.open')).toBe(false);
    expect(await isOpen()).toBe(false);
    await page.evaluate('change({ open: true })');
    expect(await isOpen()).toBe(true);
    await page.evaluate('control.destroy()');
    await page.evaluate('draw()');
    expect(await isOpen()).toBe(true);
    await page.close();
  });

  test('a float reports its state and returns to the given one', async () => {
    const page = await open(
      HTML.float,
      `input = { id: 'el', hasTrigger: true, open: false, onOpenChange: hear('open', 'open') };
       start((read, recheck) => B.createFloatControl((el, options) => B.popover(el, options), {}, read, recheck)); draw();`,
    );
    const isOpen = () => page.evaluate(`el.matches(':popover-open')`);
    await page.click('#go');
    await expect.poll(() => page.evaluate('log[0]')).toBe('open true');
    await expect.poll(isOpen).toBe(false);
    await page.evaluate('keep = true');
    await page.click('#go');
    await expect.poll(() => page.evaluate('input.open')).toBe(true);
    expect(await isOpen()).toBe(true);
    await page.evaluate('change({ open: false })');
    expect(await isOpen()).toBe(false);
    await page.close();
  });

  test('tabs keep a given id and remember their own', async () => {
    const page = await open(
      HTML.tabs,
      `input = { items: [{ id: 'a' }, { id: 'b' }], selected: 'a', onSelectedChange: hear('tab', 'selected') };
       start((read) => B.createTabsControl('u', read)); draw();`,
    );
    const shown = () => page.evaluate(`el.querySelector('[data-part="panel"]:not([hidden])').id`);
    expect([await page.evaluate('control.first'), await shown()]).toEqual(['a', 'u-a']);
    await page.click('[aria-controls="u-b"]');
    expect([await log(page), await shown()]).toEqual([['tab "b"'], 'u-a']);
    await page.evaluate(`change({ selected: 'b' })`);
    expect(await shown()).toBe('u-b');
    await page.evaluate(`change({ selected: undefined })`);
    await page.click('[aria-controls="u-a"]');
    await page.evaluate(`change({ vertical: true })`);
    expect(await shown()).toBe('u-a');
    await page.close();
  });

  test('tags follow the given values, also when they change in place', async () => {
    const page = await open(
      HTML.tags,
      `input = { value: ['x'], onValueChange: hear('tags', 'value') };
       start(B.createTagsControl); draw();`,
    );
    const count = () => page.evaluate(`el.querySelectorAll('[data-part="tag"]').length`);
    expect(await count()).toBe(1);
    await page.locator('#el input').last().fill('y');
    await page.keyboard.press('Enter');
    expect([await log(page), await count()]).toEqual([['tags ["x","y"]'], 1]);
    await page.evaluate(`input.value.push('y', 'z'); draw()`);
    expect(await count()).toBe(3);
    await page.close();
  });

  test('a field names its control and shows a given error again after submit', async () => {
    const page = await open(HTML.field, `input = { error: 'Taken' }; start(B.createFieldBinding); draw();`);
    const error = () => page.textContent('[data-part="error"]');
    expect(await page.getAttribute('label', 'for')).toBe('name');
    expect(await error()).toBe('Taken');
    await page.evaluate(`document.forms[0].addEventListener('submit', (event) => event.preventDefault())`);
    await page.fill('#name', 'other');
    await page.click('text=send');
    await expect.poll(error).toBe('Taken');
    await page.evaluate('change({ error: null })');
    expect(await error()).toBe('');
    await page.evaluate(`el.querySelector('input').after(Object.assign(document.createElement('input'), { id: 'name' }));
      el.querySelectorAll('input')[1].dataset.tk = 'input'`);
    expect(await page.evaluate('try { draw() } catch (error) { error.message }')).toMatch(/holds one control/);
    await page.close();
  });

  test('a disclosure closes again when opening is refused', async () => {
    const page = await open(
      HTML.disclosure,
      `input = { open: false, onOpenChange: hear('open', 'open') };
       start(B.createDisclosureControl); el.addEventListener('toggle', () => control.toggled(el)); draw();`,
    );
    await page.click('summary');
    await expect.poll(() => page.evaluate('log.length')).toBe(1);
    await expect.poll(() => page.evaluate('el.open')).toBe(false);
    await page.evaluate('keep = true');
    await page.click('summary');
    await expect.poll(() => page.evaluate('[input.open, el.open, control.isOpen]')).toEqual([true, true, true]);
    await page.close();
  });

  test('a notification shown before the first sync stays', async () => {
    const page = await open(
      HTML.notify,
      `input = { label: 'Early', max: 1 };
       window.control = B.createNotifyControl(() => el, () => input);
       control.notify.show({ title: 'First', onClose: (why) => log.push(why) }); control.sync();`,
    );
    const list = page.locator('[data-tk="notifications"]');
    const titles = () => page.locator('[data-tk="notification"]').count();
    expect([await titles(), await list.getAttribute('aria-label'), await log(page)]).toEqual([1, 'Early', []]);
    await page.evaluate(`input.label = 'Later'; control.sync()`);
    expect([await titles(), await list.getAttribute('aria-label')]).toEqual([1, 'Later']);
    await page.evaluate(`input.place = 'top'; control.sync()`);
    expect([await list.count(), await log(page)]).toEqual([0, ['destroy']]);
    await page.close();
  });

  test('a notification shown in a new place before sync leaves nothing in the old one', async () => {
    const page = await open(
      HTML.notify,
      `input = { place: 'top' };
       window.control = B.createNotifyControl(() => el, () => input);
       const say = (title) => control.notify.show({ title, duration: 0, onClose: (why) => log.push(title + ' ' + why) });
       say('one'); control.sync(); input.place = 'bottom'; say('two'); control.sync();`,
    );
    const places = () =>
      page.evaluate(`[...document.querySelectorAll('[data-tk="notifications"]')].map((e) => e.dataset.place)`);
    expect([await places(), await log(page)]).toEqual([['bottom'], ['one destroy']]);
    await page.evaluate('control.destroy()');
    expect([await places(), await log(page)]).toEqual([[], ['two destroy']]);
    await page.close();
  });

  test('two owners share one list of notifications, the last one removes it', async () => {
    const page = await open(
      HTML.notify,
      `const make = (find) => B.createNotifyControl(find, () => input);
       window.one = make(() => el); window.two = make(() => el); window.lost = make(() => null);
       one.sync(); two.sync(); one.notify.show({ title: 'First' }); two.notify.show({ title: 'Second' });`,
    );
    const lists = () => page.locator('[data-tk="notifications"]').count();
    expect(await lists()).toBe(1);
    await page.evaluate('one.destroy()');
    expect(await lists()).toBe(1);
    await page.evaluate('two.destroy()');
    expect(await lists()).toBe(0);
    expect(await page.evaluate(`try { lost.notify.show({ title: 'x' }) } catch (error) { error.message }`)).toMatch(
      /not while rendering/,
    );
    await page.close();
  });
});
