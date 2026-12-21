import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

vi.setConfig({ testTimeout: 20000 });
const item = (id: string, text: string, attributes = '') =>
  `<button id="${id}" data-part="item" ${attributes}>${text}</button>`;
const ITEMS =
  item('rename', 'Rename') +
  item('copy', 'Copy the link') +
  item('close', 'Close', 'aria-disabled="true"') +
  item('gone', 'Gone', 'disabled') +
  '<hr>' +
  item('grid', 'Show the grid', 'role="menuitemcheckbox"') +
  '<div role="group" aria-label="Order">' +
  item('name', 'By name', 'role="menuitemradio" aria-checked="true"') +
  item('date', 'By date', 'role="menuitemradio"') +
  '</div><hr>' +
  item('delete', 'Delete', 'data-danger');
const MENU = `<div id="m" data-tk="menu" data-tone="c" popover><div data-part="panel">${ITEMS}</div></div>`;
const HTML = `<button id="before">Before</button><button id="t" data-tk="button" popovertarget="m">More</button>${MENU}<button id="after">After</button>`;
const start = (page: Page, options = '{}') =>
  page.evaluate(`window.log = []; window.before0 = document.getElementById('root').innerHTML;
    document.getElementById('m').addEventListener('click', (e) => { const i = e.target.closest('[data-part=item]'); if (i) log.push(i.id); });
    window.m = UI.menu('#m', ${options})`);
const focus = (page: Page) => page.evaluate('document.activeElement.id');
const isOpen = (page: Page) => page.evaluate(`[m.isOpen, document.getElementById('m').matches(':popover-open')]`);
const attribute = (page: Page, id: string, name: string) => page.locator(`#${id}`).getAttribute(name);

describe.each(BROWSERS)('menu in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('it has the roles, the name and the state of a menu button', async () => {
    const page = await open(browser, HTML);
    await start(page);
    const trigger = page.getByRole('button', { name: 'More' });
    expect([await attribute(page, 't', 'aria-haspopup'), await attribute(page, 't', 'aria-expanded')]).toEqual([
      'menu',
      'false',
    ]);
    await trigger.click();
    await page.getByRole('menu', { name: 'More' }).waitFor();
    expect(await attribute(page, 't', 'aria-expanded')).toBe('true');
    expect(await page.getByRole('menuitem').count()).toBe(5);
    expect(await page.getByRole('menuitemradio', { checked: true }).textContent()).toBe('By name');
    expect(await focus(page)).toBe('rename');
    await trigger.click();
    expect(await isOpen(page)).toEqual([false, false]);
    expect(await attribute(page, 't', 'aria-expanded')).toBe('false');
    expect(await focus(page)).toBe('t');
    await page.close();
  });

  test.concurrent('arrows, Home, End and typing move the focus', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.locator('#t').focus();
    const press = async (...keys: string[]) => {
      for (const key of keys) await page.keyboard.press(key);
      return focus(page);
    };
    expect(await press('ArrowDown')).toBe('rename');
    expect(await press('ArrowDown', 'ArrowDown')).toBe('close');
    expect(await press('ArrowDown')).toBe('grid');
    expect(await press('End')).toBe('delete');
    expect(await press('ArrowDown')).toBe('rename');
    expect(await press('ArrowUp')).toBe('delete');
    expect(await press('Home')).toBe('rename');
    expect(await press('c')).toBe('copy');
    expect(await press('c')).toBe('close');
    await page.waitForTimeout(600);
    expect(await press('b', 'y', ' ', 'd')).toBe('date');
    expect(await press('Escape')).toBe('t');
    expect(await isOpen(page)).toEqual([false, false]);
    expect(await press('ArrowUp')).toBe('delete');
    expect(await press('Tab')).toBe('after');
    expect(await isOpen(page)).toEqual([false, false]);
    await page.keyboard.press('Shift+Tab');
    expect(await press('Enter')).toBe('rename');
    expect(await press('Shift+Tab')).toBe('before');
    expect(await page.evaluate('log')).toEqual([]);
    await page.close();
  });

  test.concurrent('an item acts once and closes, a disabled one does nothing', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.locator('#t').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    expect([await page.evaluate('log'), await isOpen(page), await focus(page)]).toEqual([
      ['rename'],
      [false, false],
      't',
    ]);
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');
    expect([await page.evaluate('log'), await isOpen(page), await focus(page)]).toEqual([
      ['rename', 'copy'],
      [false, false],
      't',
    ]);
    await page.locator('#t').click();
    await page.locator('#close').click({ force: true });
    expect([await page.evaluate('log'), await isOpen(page)]).toEqual([
      ['rename', 'copy'],
      [true, true],
    ]);
    await page.locator('#copy').hover();
    expect(await focus(page)).toBe('copy');
    await page.locator('#delete').click();
    expect([await page.evaluate('log.at(-1)'), await isOpen(page), await focus(page)]).toEqual([
      'delete',
      [false, false],
      't',
    ]);
    await page.close();
  });

  test.concurrent('Space keeps the menu open for a choice, a click closes it', async () => {
    const page = await open(browser, HTML);
    await start(page);
    const checked = async () =>
      Promise.all(['grid', 'name', 'date'].map((id) => page.locator(`#${id}`).getAttribute('aria-checked')));
    await page.locator('#t').click();
    await page.locator('#grid').focus();
    await page.keyboard.press('Space');
    expect([await checked(), await isOpen(page)]).toEqual([
      ['true', 'true', 'false'],
      [true, true],
    ]);
    await page.locator('#date').focus();
    await page.keyboard.press('Space');
    expect(await checked()).toEqual(['true', 'false', 'true']);
    await page.locator('#grid').click();
    expect([await checked(), await isOpen(page)]).toEqual([
      ['false', 'false', 'true'],
      [false, false],
    ]);
    await page.evaluate(`m.set({ check: false })`);
    await page.locator('#t').click();
    await page.locator('#grid').click();
    expect(await checked()).toEqual(['false', 'false', 'true']);
    await page.close();
  });

  test.concurrent('a press outside closes it', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.locator('#t').click();
    await page.mouse.click(700, 700);
    await page.waitForFunction(`!m.isOpen && document.activeElement.id === 't'`);
    await page.locator('#t').click();
    await page.locator('#before').click();
    expect(await isOpen(page)).toEqual([false, false]);
    if (name !== 'webkit') expect(await focus(page)).toBe('before');
    await page.close();
  });

  test.concurrent('it stays on the screen at every corner and scrolls when it is too tall', async () => {
    const at = ['left:0;top:0', 'right:0;top:0', 'left:0;bottom:0', 'right:0;bottom:0'];
    const page = await open(
      browser,
      at
        .map(
          (style, i) =>
            `<button id="t${i}" popovertarget="m${i}" style="position:fixed;${style}">Go</button>${MENU.replace('id="m"', `id="m${i}"`)}`,
        )
        .join(''),
    );
    await page.evaluate(`window.all = [0, 1, 2, 3].map((i) => UI.menu('#m' + i))`);
    for (let i = 0; i < 4; i++) {
      await page.locator(`#t${i}`).click();
      await page.waitForFunction(`all[${i}].isOpen`);
      const t = (await page.locator(`#t${i}`).boundingBox())!;
      const b = (await page.locator(`#m${i}`).boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(7.5);
      expect(b.x + b.width).toBeLessThanOrEqual(892.5);
      const gap = i < 2 ? b.y - t.y - t.height : t.y - b.y - b.height;
      expect(Math.abs(gap - 8)).toBeLessThan(1);
      await page.keyboard.press('Escape');
    }
    await page.setViewportSize({ width: 900, height: 260 });
    await page.locator('#t0').click();
    await page.waitForTimeout(100);
    const b = (await page.locator('#m0').boundingBox())!;
    expect(b.y + b.height).toBeLessThanOrEqual(252.5);
    await page.keyboard.press('End');
    await page.waitForTimeout(100);
    const last = (await page.locator('#m0 #delete').boundingBox())!;
    expect(last.y + last.height).toBeLessThanOrEqual(b.y + b.height);
    await page.close();
  });

  test.concurrent('it opens at a point, also from a context menu, and closes on scroll', async () => {
    const page = await open(browser, `<button id="b">B</button><div style="height:3000px"></div>${MENU}`);
    await start(page);
    await page.evaluate(
      `document.addEventListener('contextmenu', (e) => { e.preventDefault(); m.open(e); }); document.getElementById('b').focus()`,
    );
    await page.mouse.click(300, 200, { button: 'right' });
    await page.waitForTimeout(150);
    expect(await isOpen(page)).toEqual([true, true]);
    const box = (await page.locator('#m').boundingBox())!;
    expect([Math.round(box.x), Math.round(box.y)]).toEqual([300, 200]);
    await page.keyboard.press('Escape');
    expect([await isOpen(page), await focus(page)]).toEqual([[false, false], '']);
    await page.locator('#b').focus();
    await page.evaluate(`m.open({ clientX: 10, clientY: 10 }); m.close()`);
    expect(await focus(page)).toBe('b');
    await page.evaluate(`m.open({ clientX: 890, clientY: 790 })`);
    const corner = (await page.locator('#m').boundingBox())!;
    expect(corner.x + corner.width).toBeLessThanOrEqual(892.5);
    expect(corner.y + corner.height).toBeLessThanOrEqual(792.5);
    await page.evaluate('scrollTo(0, 200)');
    await page.waitForFunction('!m.isOpen');
    await page.close();
  });

  test.concurrent('Escape and a press outside close the menu and leave the dialog open', async () => {
    const page = await open(
      browser,
      `<dialog id="d" data-tk="dialog"><div data-part="panel"><h2>Wall</h2>${HTML}</div></dialog>`,
      { reducedMotion: 'reduce' },
    );
    await start(page);
    await page.evaluate(`window.d = UI.dialog('#d'); d.open()`);
    await page.locator('#t').click();
    await page.keyboard.press('Escape');
    expect([await isOpen(page), await page.evaluate('d.isOpen')]).toEqual([[false, false], true]);
    await page.locator('#t').click();
    await page.mouse.click(5, 5);
    await page.waitForFunction('!m.isOpen');
    expect(await page.evaluate('d.isOpen')).toBe(true);
    await page.mouse.click(5, 5);
    await page.waitForFunction('!d.isOpen');
    await page.close();
  });

  test.concurrent('destroy restores the markup, mount finds it, wrong use fails', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.locator('#t').click();
    await page.evaluate('m.destroy()');
    expect(await page.evaluate(`document.getElementById('root').innerHTML === before0`)).toBe(true);
    expect(await page.evaluate(`document.getElementById('m').matches(':popover-open')`)).toBe(false);
    expect(
      await page.evaluate(
        `(() => { const p = UI.mount(); const on = document.getElementById('m').hasAttribute('data-live'); p.destroy(); return on; })()`,
      ),
    ).toBe(true);
    const fault = (code: string) =>
      page.evaluate(`(() => { try { ${code}; } catch (e) { return e.message; } })()`) as Promise<string>;
    expect(await fault(`UI.menu('#m', { trigger: document.getElementById('root') })`)).toContain('must be a <button>');
    expect(
      await fault(`document.getElementById('t').removeAttribute('popovertarget'); UI.menu('#m').open()`),
    ).toContain('needs an element or a point');
    await page.close();
  });
});
