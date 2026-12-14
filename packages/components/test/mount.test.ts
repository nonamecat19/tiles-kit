import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

vi.setConfig({ testTimeout: 20000 });

const HTML = `<div id="page"><dialog id="d" data-tk="dialog"><div data-part="panel"><h2>Name</h2></div></dialog>
<figure id="c" data-tk="bars"></figure><progress id="p" data-tk="progress"></progress><div id="r" data-tk="ring" role="progressbar" aria-label="Ring"></div>
<button aria-describedby="tip">B</button><span id="tip" data-tk="tooltip">Tip</span>
<div id="t" data-tk="tabs"><div data-part="list"><button data-part="tab">One</button></div><div data-part="panel">One</div></div>
<div id="vol" data-tk="field"><label>Volume</label><output data-part="value"></output><input id="s" data-tk="slider" type="range" value="70"></div>
<div id="f" data-tk="field"><label>Note</label><textarea id="a" data-tk="input"></textarea><p data-part="count"></p></div></div>`;

describe.each(BROWSERS)('mount in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('makes everything in a fixed order and gives the markup back', async () => {
    const page = await open(browser, HTML);
    expect(
      await page.evaluate(
        `(() => { window.page = document.getElementById('page'); window.before = page.outerHTML; const seen = []; const names = ['dialog', 'bars', 'progress', 'tooltip', 'tabs', 'slider', 'textarea', 'field']; window.m = UI.mount(undefined, Object.fromEntries(names.map((n) => [n, (el) => (seen.push(n + ' ' + el.id), {})]))); return seen; })()`,
      ),
    ).toEqual([
      'field f',
      'textarea a',
      'slider s',
      'tabs t',
      'tooltip tip',
      'progress p',
      'progress r',
      'bars c',
      'dialog d',
    ]);
    expect(await page.evaluate(`document.querySelectorAll('[data-live]').length`)).toBe(2);
    await page.evaluate(`m.destroy(); m.destroy()`);
    expect(await page.evaluate(`page.outerHTML === before`)).toBe(true);
    await page.close();
  });

  test.concurrent('options are an object, a function or false', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(
      `UI.mount('#page', { progress: { waiting: 'Waiting' }, bars: (el) => ({ label: el.id, data: [{ label: 'Mon', value: 1 }] }), tabs: false, slider: () => false })`,
    );
    expect(
      await page.evaluate(
        `[p.getAttribute('aria-valuetext'), c.querySelector('ul').getAttribute('aria-label'), t.hasAttribute('data-live'), s.hasAttribute('style')]`,
      ),
    ).toEqual(['Waiting', 'c', false, false]);
    await page.close();
  });

  test.concurrent('a second run takes only new elements, destroy leaves the others', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(
      `window.mine = UI.slider('#s', { format: (v) => v + ' dB' }); window.first = UI.mount(); document.getElementById('page').insertAdjacentHTML('beforeend', '<progress id="n" data-tk="progress" value="1" max="2"></progress>'); window.second = UI.mount(document, { slider: { format: String }, progress: { waiting: 'x' } })`,
    );
    const live = `[s, p, n].map((e) => e.hasAttribute('aria-valuetext'))`;
    expect(await page.evaluate(`[...${live}, s.getAttribute('aria-valuetext')]`)).toEqual([true, false, true, '70 dB']);
    await page.evaluate(`second.destroy()`);
    expect(await page.evaluate(`[n.hasAttribute('aria-valuetext'), c.hasAttribute('data-live')]`)).toEqual([
      false,
      true,
    ]);
    await page.evaluate(`first.destroy()`);
    expect(await page.evaluate(`[c.hasAttribute('data-live'), s.getAttribute('aria-valuetext')]`)).toEqual([
      false,
      '70 dB',
    ]);
    await page.close();
  });

  test.concurrent('takes the root itself, a shadow root and names a missing one', async () => {
    const page = await open(browser, HTML);
    expect(
      await page.evaluate(
        `(() => { UI.mount(t); const host = document.createElement('div'); document.body.append(host); const root = host.attachShadow({ mode: 'open' }); root.innerHTML = '<progress data-tk="progress" value="1" max="2"></progress>'; UI.mount(root); const out = [t.hasAttribute('data-live'), c.hasAttribute('data-live'), root.firstChild.getAttribute('aria-valuetext')]; for (const wrong of ['#nowhere', null]) try { UI.mount(wrong); } catch (e) { out.push(e.message); } return out; })()`,
      ),
    ).toEqual([
      true,
      false,
      '50%',
      'tile-kit: mount() found no element for "#nowhere"',
      'tile-kit: mount() needs an element, got null. Check the selector and that the script runs after the markup.',
    ]);
    await page.close();
  });

  test.concurrent('a failure undoes what was made', async () => {
    const page = await open(browser, HTML.replace('<button aria-describedby="tip">', '<button>'));
    expect(
      await page.evaluate(
        `(() => { const page = document.getElementById('page'), before = page.outerHTML; try { UI.mount(); } catch (e) { return [e.message, page.outerHTML === before]; } })()`,
      ),
    ).toEqual([
      'tile-kit: tooltip() on <span id="tip">: needs a trigger with aria-describedby or aria-labelledby that names it, or the trigger option',
      true,
    ]);
    await page.close();
  });
});
