import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

vi.setConfig({ testTimeout: 20000 });

const HTML = `<div id="all"><div id="field" data-tk="field"><label>Mail</label><input data-tk="input" required style="color:red"><p data-part="hint">Hint</p></div>
<div data-tk="field"><label>Note</label><textarea id="textarea" data-tk="input" style="width:200px">Hi</textarea><p data-part="count"><b>0</b></p></div>
<div data-tk="field"><label>Volume</label><output data-part="value">?</output><input id="slider" data-tk="slider" type="range" value="70" style="width:90%;--_v:.7"><p data-part="hint">Percent</p></div>
<div id="tabs" data-tk="tabs"><div data-part="list"><button data-part="tab">One</button><button data-part="tab" type="submit">Two</button></div><div data-part="panel">One</div><div data-part="panel" tabindex="-1">Two</div></div>
<button id="b" aria-describedby="tooltip" style="anchor-name:--mine">B</button><span id="tooltip" data-tk="tooltip" style="margin:3px">Tip</span>
<div data-tk="measure"><span data-part="value">20%</span><progress id="progress" data-tk="progress" max="100" style="width:50%" value="20">20%</progress></div>
<figure id="bars" data-tk="bars"><figcaption>Steps</figcaption><ul data-part="plot"><li data-part="bar" data-value="5"><span data-part="label">Mon</span> <span data-part="value">5</span></li></ul></figure>
<dialog id="dialog" data-tk="dialog"><div data-part="panel"><h2>Title</h2><button>Ok</button></div></dialog></div>`;

const CASES: { name: string; option: string; use: string; look: string; wrong?: [string, string] }[] = [
  {
    name: 'field',
    option: `{ message: () => 'Needed' }`,
    use: `h.check()`,
    look: `h.element.querySelector('[data-part=error]').textContent === 'Needed'`,
  },
  {
    name: 'textarea',
    option: `{ max: 1 }`,
    use: `h.refresh()`,
    look: `document.querySelector('[data-part=count]').textContent`,
    wrong: [`<div id="w"></div>`, 'tile-kit: textarea() on <div id="w">: needs <textarea>'],
  },
  {
    name: 'slider',
    option: `{ format: (v) => v + ' %' }`,
    use: `void (h.element.value = '30')`,
    look: `h.output.textContent + h.element.getAttribute('aria-valuetext')`,
    wrong: [
      `<input type="text" id="w">`,
      'tile-kit: slider() on <input type="text" id="w">: needs <input type="range">',
    ],
  },
  {
    name: 'tabs',
    option: `{ manual: true }`,
    use: `h.select(h.element.querySelectorAll('[data-part=panel]')[1].id)`,
    look: `(() => { const [a, b] = h.element.querySelectorAll('[data-part=tab]'); a.focus(); a.click(); a.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); return a.getAttribute('aria-selected'); })()`,
  },
  {
    name: 'tooltip',
    option: `{ delay: 0 }`,
    use: `h.show()`,
    look: `(() => { h.hide(); const set = window.setTimeout; let ms = null; window.setTimeout = (_, t) => ((ms = t), 0); const now = performance.now; performance.now = () => 1e9; b.dispatchEvent(new PointerEvent('pointerenter')); performance.now = now; window.setTimeout = set; return ms; })()`,
  },
  {
    name: 'progress',
    option: `{ value: null, waiting: 'Wait' }`,
    use: `h.set({ value: 64 })`,
    look: `[h.value, h.element.getAttribute('aria-valuetext')].join()`,
    wrong: [
      `<div id="w"></div>`,
      'tile-kit: progress() on <div id="w">: needs <progress> or an element with role="progressbar"',
    ],
  },
  {
    name: 'bars',
    option: `{ data: [{ label: 'x', value: 1 }], look: 'rows', label: 'Own' }`,
    use: `h.set({ grid: true })`,
    look: `[JSON.stringify(h.data), h.element.dataset.look, h.element.querySelector('ul').getAttribute('aria-label')].join()`,
  },
  {
    name: 'dialog',
    option: `{ dismiss: false }`,
    use: `h.open()`,
    look: `(() => { h.open(); const at = { bubbles: true, clientX: 1, clientY: 1 }; h.element.dispatchEvent(new PointerEvent('pointerdown', at)); h.element.dispatchEvent(new PointerEvent('pointerup', at)); return h.isOpen; })()`,
    wrong: [`<div id="w"></div>`, 'tile-kit: dialog() on <div id="w">: needs <dialog>'],
  },
];

describe.each(BROWSERS)('widgets in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent.each(CASES)('$name has the common lifecycle', async ({ name: make, option, use, look, wrong }) => {
    const page = await open(browser, HTML, { reducedMotion: 'reduce' });
    await page.evaluate(
      `window.box = document.getElementById('all'); window.before = box.outerHTML; window.el = document.getElementById('${make}'); window.message = (target) => { try { UI.${make}(target); return 'made'; } catch (e) { return e.constructor.name + ' ' + e.message; } }`,
    );
    expect(await page.evaluate(`message('#nowhere')`)).toBe(
      `TypeError tile-kit: ${make}() found no element for "#nowhere"`,
    );
    expect(await page.evaluate(`message(null)`)).toBe(
      `TypeError tile-kit: ${make}() needs an element, got null. Check the selector and that the script runs after the markup.`,
    );
    if (wrong)
      expect(
        await page.evaluate(
          `(() => { const w = document.createElement('div'); w.innerHTML = '${wrong[0]}'; return [message(w.firstChild), w.innerHTML]; })()`,
        ),
      ).toEqual([`Error ${wrong[1]}`, wrong[0]]);

    await page.evaluate(`window.h = UI.${make}('#${make}')`);
    expect(await page.evaluate(`[h.element === el, UI.${make}(el) === h, h.set({}) === h]`)).toEqual([
      true,
      true,
      true,
    ]);
    if (make === 'field') await page.evaluate(use);
    const plain = await page.evaluate(look);
    expect(await page.evaluate(`UI.${make}(el, ${option}) === h`)).toBe(true);
    const changed = await page.evaluate(look);
    expect(changed).not.toEqual(plain);
    await page.evaluate(`UI.${make}(el)`);
    expect(await page.evaluate(look)).toEqual(changed);
    await page.evaluate(`h.set(Object.fromEntries(Object.keys(${option}).map((key) => [key, undefined])))`);
    expect(await page.evaluate(look)).toEqual(plain);

    await page.evaluate(use);
    await page.evaluate(`h.destroy(); h.destroy()`);
    expect(await page.evaluate(`box.outerHTML`)).toBe(await page.evaluate('before'));
    expect(await page.evaluate(`h.set(${option}) === h && box.outerHTML === before`)).toBe(true);
    if (make !== 'progress' && make !== 'bars') await page.evaluate(use);
    await page.evaluate(`document.activeElement.blur()`);
    if (make !== 'slider') expect(await page.evaluate(`box.outerHTML`)).toBe(await page.evaluate('before'));

    expect(await page.evaluate(`(window.again = UI.${make}(el)) !== h`)).toBe(true);
    await page.evaluate(`again.destroy()`);
    expect(await page.evaluate(`box.outerHTML`)).toBe(await page.evaluate('before'));
    await page.close();
  });

  test.concurrent('a failed option change keeps the old options', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(`window.h = UI.progress('#progress', { value: 5 })`);
    expect(
      await page.evaluate(
        `(() => { try { h.set({ value: 7, format: () => { throw new Error('mine'); } }); } catch (e) { return e.message; } })()`,
      ),
    ).toBe('mine');
    expect(await page.evaluate(`[h.value, h.element.getAttribute('aria-valuetext')]`)).toEqual([5, '5%']);
    expect(await page.evaluate(`[h.set({ value: 9 }).value, h.element.getAttribute('aria-valuetext')]`)).toEqual([
      9,
      '9%',
    ]);
    await page.close();
  });

  test.concurrent('a widget that cannot be made leaves the markup alone', async () => {
    const page = await open(browser, HTML);
    expect(
      await page.evaluate(
        `(() => { const box = document.getElementById('all'), before = box.outerHTML; const out = []; for (const [make, options] of [['bars', { format: () => { throw new Error('mine'); } }], ['slider', { format: () => { throw new Error('mine'); } }]]) { try { UI[make]('#' + make, options); } catch (e) { out.push(e.message, box.outerHTML === before, UI[make]('#' + make).element.id); } } return out; })()`,
      ),
    ).toEqual(['mine', true, 'bars', 'mine', false, 'slider']);
    await page.close();
  });

  test.concurrent('elements of a frame work', async () => {
    const page = await open(browser, `<iframe></iframe>`);
    expect(
      await page.evaluate(
        `(() => { const doc = document.querySelector('iframe').contentDocument; doc.body.innerHTML = '<input type="range" value="20">'; const s = UI.slider(doc.querySelector('input')); return s.element.style.getPropertyValue('--_v'); })()`,
      ),
    ).toBe('0.2');
    await page.close();
  });
});
