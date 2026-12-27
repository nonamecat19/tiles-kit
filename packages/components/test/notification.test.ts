import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch, open, quiet, stopClock } from './browser.helpers';

const HTML = `<button id="go" data-tk="button">Go</button><dialog id="d" data-tk="dialog"><div data-part="panel"><h2 data-part="title">Name</h2><button id="in" data-tk="button">Inside</button></div></dialog>`;
const start = (page: Page, options = '') =>
  page.evaluate(`window.n = UI.notifications({ root: document.getElementById('root'), ${options} })`);
const titles = `[...n.element.querySelectorAll('[data-tk=notification]:not([data-closing]) [data-part=title]')].map((e) => e.textContent)`;
const count = (page: Page, wanted: number) => page.waitForFunction(`${titles}.length === ${wanted}`);

describe.each(BROWSERS)('notifications in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('strings stay text, live regions speak, the landmark has a name', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.evaluate(
      `n.show({ title: '<img src=x onerror=alert(1)>', text: '<b>x</b>', kind: 'warning' }); n.show({ title: 'Lost connection', urgent: true })`,
    );
    expect(await page.evaluate(`n.element.querySelectorAll('img,b').length`)).toBe(0);
    expect(await page.getByRole('region', { name: 'Notifications' }).count()).toBe(1);
    expect(await page.getByRole('group', { name: 'Warning: <img' }).count()).toBe(1);
    await page.waitForFunction(
      `n.element.querySelector('[role=status]').textContent === 'Warning: <img src=x onerror=alert(1)>. <b>x</b>' && n.element.querySelector('[role=alert]').textContent === 'Lost connection'`,
    );
    expect(await page.evaluate(`UI.notifications({ root: document.getElementById('root') }) === n`)).toBe(true);
    await page.evaluate(`n.destroy()`);
    expect(await page.evaluate(`document.querySelector('[data-tk=notifications]')`)).toBe(null);
    await page.close();
  });

  test.concurrent('time stops under the pointer and with keyboard focus, never runs with actions', async () => {
    const page = await open(browser, HTML, { reducedMotion: 'reduce' });
    const pass = await stopClock(page);
    await start(page, 'duration: 700');
    await page.evaluate(`n.show({ title: 'Kept', actions: [{ text: 'Undo' }] }); n.show({ title: 'Short' })`);
    await page.locator('[data-tk=notification]').last().hover();
    await pass(950);
    expect(await page.evaluate(titles)).toEqual(['Kept', 'Short']);
    await page.mouse.move(5, 5);
    await pass(500);
    expect(await page.evaluate(titles)).toEqual(['Kept', 'Short']);
    await pass(300);
    expect(await page.evaluate(titles)).toEqual(['Kept']);
    await pass(900);
    expect(await page.evaluate(titles)).toEqual(['Kept']);
    await page.keyboard.press('Tab');
    await page.evaluate(`n.show({ title: 'Again' }); n.focus()`);
    await pass(950);
    expect(await page.evaluate(titles)).toEqual(['Kept', 'Again']);
    await page.close();
  });

  test.concurrent('Escape closes the focused one, focus goes to the neighbor and then back', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.locator('#go').focus();
    await page.evaluate(`n.show({ title: 'One' }); n.show({ title: 'Two' })`);
    await page.keyboard.press('Shift');
    await page.evaluate(`n.focus()`);
    await page.keyboard.press('Escape');
    expect(
      await page.evaluate(`[${titles}, document.activeElement.querySelector('[data-part=title]').textContent]`),
    ).toEqual([['One'], 'One']);
    await page.keyboard.press('Escape');
    expect(await page.evaluate(`[${titles}.length, document.activeElement.id]`)).toEqual([0, 'go']);
    await page.close();
  });

  test.concurrent('extra ones wait, urgent ones do not, neighbors glide to new places', async () => {
    const page = await open(browser, HTML);
    await start(page, 'max: 2');
    await page.evaluate(
      `window.closed1 = 0; window.h = [1, 2, 3].map((i) => n.show({ title: 'N' + i, onClose: () => closed1++ }))`,
    );
    expect(await page.evaluate(titles)).toEqual(['N1', 'N2']);
    await quiet(page);
    const ys = (await page.evaluate(
      `new Promise((r) => { const e = n.element.querySelector('[data-tk=notification]'); const out = [e.getBoundingClientRect().top]; h[1].close(); const look = () => { out.push(e.getBoundingClientRect().top); out.length < 50 ? requestAnimationFrame(look) : r(out); }; look(); })`,
    )) as number[];
    expect(Math.abs(ys[1]! - ys[0]!)).toBeLessThan(1);
    expect(await page.evaluate(`[${titles}, closed1]`)).toEqual([['N1', 'N3'], 1]);
    await page.evaluate(
      `h.push(n.show({ title: 'N4' })); n.show({ title: 'Now', urgent: true }); h[3].update({ title: 'N4 changed' })`,
    );
    expect(await page.evaluate(titles)).toEqual(['N1', 'N3', 'Now']);
    await page.evaluate(`h[0].close(); h[2].close()`);
    await page.waitForFunction(`${titles}.join() === 'Now,N4 changed'`);
    await page.evaluate(`n.clear()`);
    await count(page, 0);
    await page.waitForFunction(`!n.element.querySelector('[data-tk=notification]')`);
    await page.close();
  });

  test.concurrent('onClose runs once for each message and says why', async () => {
    const page = await open(browser, HTML, { reducedMotion: 'reduce' });
    await start(page, 'max: 1');
    await page.evaluate(
      `window.why = []; window.add = (title, more) => n.show({ title, onClose: (reason) => why.push(title + ' ' + reason), ...more })`,
    );
    const next = async (title: string, more: string, close: () => Promise<unknown>) => {
      await page.evaluate(`window.h = add('${title}', ${more})`);
      await close();
      await count(page, 0);
    };
    await next('a', `{ actions: [{ text: 'Undo' }] }`, () => page.getByRole('button', { name: 'Undo' }).click());
    await next('b', '{}', () => page.getByRole('button', { name: 'Close' }).click());
    await next('c', '{}', () => page.evaluate(`n.focus()`).then(() => page.keyboard.press('Escape')));
    await next('d', '{}', () => page.evaluate(`h.close(); h.close()`));
    await page.mouse.move(5, 5);
    await next('e', '{ duration: 50 }', () => Promise.resolve());
    await next('f', '{}', () => page.evaluate(`add('g'); n.clear()`));
    await page.evaluate(`add('h'); add('i'); window.last = add('j'); last.close(); n.destroy(); n.destroy()`);
    await page.evaluate(`last.close(); add('k').close(); n.clear()`);
    expect(await page.evaluate('why')).toEqual([
      'a action',
      'b close',
      'c close',
      'd close',
      'e timeout',
      'g clear',
      'f clear',
      'j close',
      'h destroy',
      'i destroy',
    ]);
    await page.close();
  });

  test.concurrent('options apply to later messages, the root and the place are fixed', async () => {
    const page = await open(browser, HTML, { reducedMotion: 'reduce' });
    await start(page, `max: 1, words: { done: 'Fertig' }`);
    await page.evaluate(`n.show({ title: 'One', kind: 'done' }); n.show({ title: 'Two', kind: 'error' })`);
    expect(await page.evaluate(titles)).toEqual(['Fertig: One']);
    await page.evaluate(
      `UI.notifications({ root: '#root', max: undefined, label: 'Meldungen', closeLabel: 'Zu', tone: 'a', words: { done: undefined } }); n.show({ title: 'Three', kind: 'done' })`,
    );
    expect(await page.evaluate(titles)).toEqual(['Fertig: One', 'Error: Two', 'Done: Three']);
    expect(
      await page.evaluate(
        `[n.element.getAttribute('aria-label'), n.element.lastElementChild.dataset.tone, n.element.lastElementChild.lastElementChild.getAttribute('aria-label')]`,
      ),
    ).toEqual(['Meldungen', 'a', 'Zu']);
    const fails = (code: string) =>
      page.evaluate(`(() => { try { ${code}; } catch (e) { return e.message; } })()`) as Promise<string>;
    expect(await fails(`n.set({ place: 'top' })`)).toBe(
      'tiles-kit: notifications() on <section data-tk="notifications">: the place is fixed at "bottom-end"; call notifications() with the new place instead',
    );
    expect(await fails(`n.set({ root: document.body })`)).toContain('the root is fixed');
    expect(await fails(`UI.notifications({ root: '#nowhere' })`)).toBe(
      'tiles-kit: notifications() found no element for "#nowhere"',
    );
    await page.close();
  });

  test.concurrent('it moves into a modal dialog and back', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.evaluate(
      `n.show({ title: 'Before', actions: [{ text: 'Undo', onClick: () => window.undone = true }] }); window.d = document.getElementById('d'); window.api = UI.dialog(d); api.open()`,
    );
    await page.waitForFunction(`n.element.parentNode === d && !d.hasAttribute('data-moving')`);
    await page.evaluate(`n.show({ title: 'During' })`);
    await page.getByRole('button', { name: 'Undo' }).click();
    expect(await page.evaluate(`[window.undone, d.open, ${titles}]`)).toEqual([true, true, ['During']]);
    await page.evaluate(`n.focus()`);
    await page.keyboard.press('Escape');
    expect(await page.evaluate(`[d.open, api.isOpen, ${titles}.length]`)).toEqual([true, true, 0]);
    await page.evaluate(`n.show({ title: 'Last' }); api.close()`);
    await page.waitForFunction(`!d.open && n.element.parentNode.id === 'root' && n.element.matches(':popover-open')`);
    expect(await page.evaluate(titles)).toEqual(['Last']);
    await page.evaluate(`api.open()`);
    await page.waitForFunction(`n.element.parentNode === d`);
    await page.evaluate(`d.remove()`);
    await page.waitForFunction(`n.element.isConnected && n.element.matches(':popover-open')`);
    await page.close();
  });

  test.concurrent.each(['top-end', 'bottom', 'bottom-start'])('it fits a phone at %s', async (place) => {
    const page = await open(browser, HTML, { width: 390, reducedMotion: 'reduce' });
    await start(page, `place: '${place}'`);
    await page.evaluate(
      `n.show({ title: 'A rather long title that needs more than one line', text: 'Text '.repeat(20), kind: 'done' }); n.show({ title: 'Two' })`,
    );
    const box = (await page.locator('[data-tk=notification]').first().boundingBox())!;
    expect([box.x, box.width]).toEqual([16, 358]);
    expect(await page.evaluate(`[document.documentElement.scrollWidth, ${titles}[0]]`)).toEqual([
      390,
      place === 'top-end' ? 'Two' : 'Done: A rather long title that needs more than one line',
    ]);
    await page.close();
  });
});
