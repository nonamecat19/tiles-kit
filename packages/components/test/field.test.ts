import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

const HTML = `<form id="f"><div data-tk="field" id="mail"><label>Email</label><input data-tk="input" type="email" required name="mail"><p data-part="hint">For receipts</p></div>
<div data-tk="field" id="pass"><label>Password</label><span data-part="box"><input data-tk="input" type="password" minlength="8"><button type="button" data-tk="button" data-look="plain" data-part="reveal">Show</button></span></div>
<button data-tk="button">Send</button></form>`;
const state = `(() => { const i = document.querySelector('#mail input'); const e = document.querySelector('#mail [data-part=error]'); return [i.getAttribute('aria-invalid'), e.textContent !== '', getComputedStyle(e).display, i.getAttribute('aria-describedby').split(' ').map((id) => document.getElementById(id).dataset.part).join()]; })()`;

describe.each(BROWSERS)('field in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('says what is wrong after leaving, not while typing, and clears itself', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(
      `window.before = document.getElementById('mail').innerHTML; window.f = UI.field(document.getElementById('mail'))`,
    );
    await page.getByLabel('Email').fill('ann');
    expect(await page.evaluate(state)).toEqual([null, false, 'none', 'hint']);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(state)).toEqual(['true', true, 'block', 'hint,error']);
    await page.getByLabel('Email').fill('ann@example.com');
    expect(await page.evaluate(state)).toEqual([null, false, 'none', 'hint']);
    await page.evaluate(`f.setError('Already taken')`);
    expect(
      await page.evaluate(
        `[document.querySelector('#mail [data-part=error]').textContent, document.querySelector('#mail input').validity.valid]`,
      ),
    ).toEqual(['Already taken', false]);
    await page.getByLabel('Email').press('End');
    await page.keyboard.type('x');
    expect(await page.evaluate(state)).toEqual([null, false, 'none', 'hint']);
    await page.evaluate(`f.destroy()`);
    expect(await page.evaluate(`document.getElementById('mail').innerHTML === before`)).toBe(true);
    await page.close();
  });

  test.concurrent('submitting an empty form moves focus to the first problem, reset forgets it', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(`document.querySelectorAll('[data-tk=field]').forEach((e) => UI.field(e))`);
    await page.getByText('Send').click();
    expect(await page.evaluate(`document.activeElement.name`)).toBe('mail');
    expect(((await page.evaluate(state)) as unknown[])[0]).toBe('true');
    await page.evaluate(`document.getElementById('f').reset()`);
    expect(((await page.evaluate(state)) as unknown[])[0]).toBe(null);
    await page.close();
  });

  test.concurrent('a description by the author and by a tooltip survive', async () => {
    const page = await open(
      browser,
      `<p id="note">Note</p><div data-tk="field" id="own"><label>Name</label><input data-tk="input" required aria-describedby=" note "><p data-part="hint" id="h">Hint</p></div><span id="tip" data-tk="tooltip">Tip</span>`,
    );
    await page.evaluate(
      `window.i = document.querySelector('input'); window.before = i.outerHTML; window.f = UI.field('#own'); window.e = document.querySelector('[data-part=error]').id; window.refs = () => i.getAttribute('aria-describedby').split(e).join('error')`,
    );
    expect(await page.evaluate('refs()')).toBe('note h');
    await page.evaluate(`window.tip = UI.tooltip('#tip', { trigger: i }); f.check()`);
    expect(await page.evaluate('refs()')).toBe('note h tip error');
    await page.evaluate(`void (i.value = 'Ann'); f.check()`);
    expect(await page.evaluate('refs()')).toBe('note h tip');
    await page.evaluate(`f.destroy()`);
    expect(await page.evaluate('refs()')).toBe('note tip');
    await page.evaluate(`tip.destroy()`);
    expect(await page.evaluate(`i.getAttribute('aria-describedby')`)).toBe('note');
    await page.evaluate(
      `i.outerHTML = before; i = document.querySelector('input'); f = UI.field('#own'); f.setError('Taken'); f.destroy()`,
    );
    expect(await page.evaluate(`[i.outerHTML === before, i.validity.customError]`)).toEqual([true, false]);
    await page.close();
  });

  test.concurrent('refresh() links a new hint and what a framework has overwritten', async () => {
    const page = await open(
      browser,
      `<div data-tk="field" id="own"><label>Name</label><input data-tk="input" required><p data-part="error" id="e"></p></div>`,
    );
    const got = await page.evaluate(`(() => {
      const own = document.getElementById('own');
      const i = own.querySelector('input');
      const before = own.innerHTML;
      const refs = () => i.getAttribute('aria-describedby');
      const f = UI.field(own);
      const out = [refs()];
      f.refresh();
      out.push(refs());
      f.check();
      own.insertAdjacentHTML('beforeend', '<p data-part="hint" id="h">Hint</p>');
      f.refresh();
      out.push(refs());
      i.setAttribute('aria-describedby', 'other');
      f.refresh();
      out.push(refs(), i.getAttribute('aria-invalid'));
      own.lastElementChild.remove();
      f.refresh();
      out.push(refs());
      i.removeAttribute('aria-describedby');
      f.destroy();
      f.refresh();
      return [...out, own.innerHTML === before];
    })()`);
    expect(got).toEqual([null, null, 'e h', 'other h e', 'true', 'other e', true]);
    await page.close();
  });

  test.concurrent('a select is checked like an input', async () => {
    const page = await open(
      browser,
      `<form id="f"><div data-tk="field" id="s"><label>Room</label><select data-tk="select" required><option value="">Choose</option><option>Hall</option></select></div></form>`,
    );
    await page.evaluate(`window.f = UI.field(document.getElementById('s')); void 0`);
    expect(
      await page.evaluate(
        `[f.check(), document.querySelector('select').getAttribute('aria-invalid'), getComputedStyle(document.querySelector('[data-part=error]')).display]`,
      ),
    ).toEqual([false, 'true', 'block']);
    await page.getByLabel('Room').selectOption('Hall');
    expect(await page.evaluate(`document.querySelector('select').getAttribute('aria-invalid')`)).toBe(null);
    await page.close();
  });

  test.concurrent('a read-only input takes the text color of what is behind it', async () => {
    const page = await open(
      browser,
      `<input id="alone" data-tk="input" readonly value="a"><span data-part="box"><input id="boxed" data-tk="input" readonly value="a"></span>`,
      { theme: 'device' },
    );
    const got = (await page.evaluate(
      `[document.getElementById('root'), document.getElementById('alone'), document.querySelector('[data-part=box]'), document.getElementById('boxed')].map((e) => getComputedStyle(e).color)`,
    )) as string[];
    expect(got[1]).toBe(got[0]);
    expect(got[3]).toBe(got[2]);
    expect(got[3]).not.toBe(got[0]);
    await page.close();
  });

  test.concurrent('the password can be shown', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(`UI.field(document.getElementById('pass'))`);
    await page.getByText('Show').click();
    expect(
      await page.evaluate(
        `[document.querySelector('#pass input').type, document.querySelector('#pass button').getAttribute('aria-pressed')]`,
      ),
    ).toEqual(['text', 'true']);
    await page.close();
  });
});
