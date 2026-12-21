import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

vi.setConfig({ testTimeout: 30000 });

const field = (label: string, control: string, tail = '') =>
  `<div data-tk="field"><label>${label}</label>${control}<p data-part="hint">Hint</p>${tail}</div>`;
const button = (part: string, name: string) =>
  `<button type="button" data-tk="button" data-part="${part}" data-look="plain" data-icon aria-label="${name}"></button>`;
const stepper = (attributes: string) =>
  `<span data-tk="stepper" data-part="box">${button('less', 'Decrease')}<input data-tk="input" type="number" ${attributes}>${button('more', 'Increase')}</span>`;
const range = (attributes = '', values = [30, 70]) =>
  `<output data-part="value"></output><div data-tk="range"><input data-tk="slider" type="range" name="pay" aria-label="From" value="${values[0]}" ${attributes}><input data-tk="slider" type="range" name="pay" aria-label="To" value="${values[1]}" ${attributes}></div>`;
const tags = (attributes = '') =>
  `<div data-tk="tags" data-part="box"><input data-tk="input" name="skills" ${attributes}></div>`;
const search = `<span data-tk="search" data-part="box"><input data-tk="input" type="search" value="tiles">${button('clear', 'Clear')}</span>`;
const rating = (attributes = '') =>
  `<div data-tk="rating" role="radiogroup">${[1, 2, 3, 4, 5].map((n) => `<input type="radio" name="stars" value="${n}" aria-label="${n} of 5" ${attributes}>`).join('')}</div>`;
const form = (inside: string) =>
  `<form id="f">${inside}<button id="send">Send</button><button type="reset">Reset</button></form>`;
const data = (page: Page, name: string) =>
  page.evaluate(`new FormData(document.getElementById('f')).getAll('${name}').join('|')`);
const start = (page: Page, options = '{}') =>
  page.evaluate(
    `(() => { window.f = document.getElementById('f'); window.before = f.outerHTML; f.addEventListener('submit', (e) => { e.preventDefault(); window.sent = (window.sent ?? 0) + 1; }); window.heard = []; for (const type of ['input', 'change']) f.addEventListener(type, (e) => heard.push(type + ' ' + e.target.value)); window.m = UI.mount(f, ${options}); })()`,
  );
const restores = async (page: Page) => {
  await page.evaluate('m.destroy()');
  expect(await page.evaluate('f.outerHTML')).toBe(await page.evaluate('before'));
};
const error = (page: Page) => page.locator('[data-part="error"]');

describe.each(BROWSERS)('controls in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('the stepper keeps to the limits and the step', async ({ expect }) => {
    const page = await open(
      browser,
      form(field('Guests', stepper('name="guests" min="1" max="6" step="2" value="3"'))),
    );
    await start(page);
    const input = page.getByRole('spinbutton', { name: 'Guests' });
    const [less, more] = [page.getByLabel('Decrease'), page.getByLabel('Increase')];
    await more.click();
    expect(await data(page, 'guests')).toBe('5');
    expect(await page.evaluate('heard')).toEqual(['input 5', 'change 5']);
    expect(await more.getAttribute('aria-disabled')).toBe('true');
    await more.click({ force: true });
    expect(await page.evaluate('heard.length')).toBe(2);
    await less.click();
    await less.click();
    expect([await input.inputValue(), await less.getAttribute('aria-disabled')]).toEqual(['1', 'true']);
    await page.evaluate(`document.querySelector('input').value = ''`);
    expect(await less.getAttribute('aria-disabled')).toBe(null);
    await more.click();
    expect(await input.inputValue()).toBe('1');
    await page.evaluate(`document.querySelector('input').disabled = true`);
    await expect.poll(() => more.getAttribute('aria-disabled')).toBe('true');
    await page.evaluate(`document.querySelector('input').disabled = false`);
    await input.fill('40');
    await input.press('Tab');
    expect([await input.getAttribute('aria-invalid'), await error(page).isVisible()]).toEqual(['true', true]);
    await restores(page);
    await page.close();
  });

  test.concurrent('the range holds the gap from the keyboard and reports both values', async ({ expect }) => {
    const page = await open(browser, form(field('Pay', range('step="5"', [40, 60]))));
    await start(page, '{ range: { gap: 10, format: (v) => v + " k" } }');
    const [low, high] = [page.getByLabel('From'), page.getByLabel('To')];
    for (let i = 0; i < 4; i++) await low.press('ArrowRight');
    expect([await data(page, 'pay'), await page.locator('output').textContent()]).toEqual(['50|60', '50 k – 60 k']);
    expect(await low.getAttribute('aria-valuetext')).toBe('50 k');
    await high.press('Home');
    expect(await data(page, 'pay')).toBe('50|60');
    await high.press('End');
    await low.press('End');
    expect(await data(page, 'pay')).toBe('90|100');
    expect(
      await page.evaluate(
        `[...document.querySelectorAll('[data-tk=range]')].map((e) => [e.getAttribute('role'), e.ariaLabelledByElements?.[0]?.textContent ?? document.getElementById(e.getAttribute('aria-labelledby')).textContent, document.getElementById(e.getAttribute('aria-describedby')).textContent])[0]`,
      ),
    ).toEqual(['group', 'Pay', 'Hint']);
    await page.getByText('Reset').click();
    await expect.poll(() => page.locator('output').textContent()).toBe('40 k – 60 k');
    await restores(page);
    await page.close();
  });

  test.concurrent(
    'the range is dragged from the thumb and the track, also when the thumbs meet',
    async ({ expect }) => {
      for (const dir of ['ltr', 'rtl'])
        for (const theme of ['masonry', 'keys']) {
          const page = await open(
            browser,
            `<div dir="${dir}" style="width:440px">${form(field('Pay', range('', [50, 50])))}</div>`,
            { theme },
          );
          await start(page);
          const box = (await page.locator('[data-tk="range"]').boundingBox())!;
          const y = box.y + box.height / 2;
          const go = dir === 'ltr' ? 1 : -1;
          const middle = box.x + box.width / 2;
          const drag = async (from: number, by: number) => {
            await page.mouse.move(from, y);
            await page.mouse.down();
            await page.mouse.move(from + (go * by) / 2, y, { steps: 3 });
            await page.mouse.move(from + go * by, y, { steps: 3 });
            await page.mouse.up();
          };
          const values = async () => ((await data(page, 'pay')) as string).split('|').map(Number);
          await drag(middle, -80);
          expect((await values())[0], `${dir} ${theme} low`).toBeLessThan(40);
          expect((await values())[1]).toBe(50);
          await drag(middle, 80);
          const [low, high] = await values();
          expect(high, `${dir} ${theme} high`).toBeGreaterThan(60);
          await page.mouse.click(box.x + (go > 0 ? 4 : box.width - 4), y);
          expect(await values()).toEqual([0, high]);
          expect(await page.evaluate(`document.activeElement.ariaLabel`)).toBe('From');
          expect(low).toBeGreaterThan(0);
          await drag(box.x + (go > 0 ? 4 : box.width - 4), 430);
          expect(await values()).toEqual([high, high]);
          await page.evaluate(`document.querySelectorAll('input').forEach((e) => { e.disabled = true; })`);
          await page.mouse.click(box.x + 40, y);
          expect(await page.evaluate(`document.querySelector('input').value`)).toBe(String(high));
          await page.close();
        }
    },
  );

  test.concurrent('tags come from Enter, a comma, a paste and leaving the field', async ({ expect }) => {
    const page = await open(browser, form(field('Skills', tags('value="React, CSS"'))));
    await start(page);
    const input = page.getByRole('textbox', { name: 'Skills' });
    const say = page.locator('[data-part="say"]');
    expect(await data(page, 'skills')).toBe('React|CSS');
    await input.focus();
    await page.keyboard.type('Go');
    await page.keyboard.press('Enter');
    await page.keyboard.type(' Rust ,C');
    expect([await data(page, 'skills'), await input.inputValue(), await say.textContent()]).toEqual([
      'React|CSS|Go|Rust',
      'C',
      'Added: Rust',
    ]);
    await page.evaluate(
      `(() => { const d = new DataTransfer(); d.setData('text/plain', '++, SQL\\nCSS,,'); const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: d }); if (!e.clipboardData?.getData('text')) Object.defineProperty(e, 'clipboardData', { value: d }); document.querySelector('[data-tk=input]').dispatchEvent(e); })()`,
    );
    expect(await data(page, 'skills')).toBe('React|CSS|Go|Rust|C++|SQL');
    expect(await say.textContent()).toBe('Already there: CSS');
    await page.keyboard.type('Vue');
    await page.keyboard.press('Tab');
    await expect.poll(() => data(page, 'skills')).toBe('React|CSS|Go|Rust|C++|SQL|Vue');
    expect(await page.evaluate('window.sent')).toBe(undefined);
    await input.press('Enter');
    expect(await page.evaluate('window.sent')).toBe(1);
    await page.close();
  });

  test.concurrent('tags are removed by Backspace and by their button, focus stays near', async ({ expect }) => {
    const page = await open(browser, form(field('Skills', tags('value="React, CSS, Go, SQL"'))));
    await start(page, '{ tags: { onChange: (v) => (window.last = v.join()) } }');
    const input = page.getByRole('textbox', { name: 'Skills' });
    await input.press('Backspace');
    expect(await page.evaluate('last')).toBe('React,CSS,Go');
    await input.fill('x');
    await input.press('Backspace');
    expect(await data(page, 'skills')).toBe('React|CSS|Go');
    const focused = () => page.evaluate(`document.activeElement.getAttribute('aria-label')`);
    await page.getByLabel('Remove CSS').press('Enter');
    expect([await data(page, 'skills'), await focused()]).toEqual(['React|Go', 'Remove Go']);
    await page.getByLabel('Remove Go').press('Enter');
    expect(await focused()).toBe('Remove React');
    await page.getByLabel('Remove React').press('Enter');
    expect(await page.evaluate(`document.activeElement === document.querySelector('[data-tk=input]')`)).toBe(true);
    await page.getByText('Reset').click();
    await expect.poll(() => data(page, 'skills')).toBe('React|CSS|Go|SQL');
    await page.evaluate(`document.querySelector('[data-tk=input]').disabled = true`);
    await expect.poll(() => page.locator('[data-part="remove"]:visible').count()).toBe(0);
    expect(await data(page, 'skills')).toBe('');
    await page.evaluate(`document.querySelector('[data-tk=input]').disabled = false`);
    await restores(page);
    await page.close();
  });

  test.concurrent('tags leave text alone while an input method is composing', async ({ expect }) => {
    const page = await open(browser, form(field('Skills', tags())));
    await start(page);
    const press = (init: string) =>
      page.evaluate(
        `(() => { const i = document.querySelector('[data-tk=input]'); i.value = 'にほん'; const e = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ${init} }); i.dispatchEvent(e); return [e.defaultPrevented, i.value]; })()`,
      );
    expect(await press('isComposing: true')).toEqual([false, 'にほん']);
    expect(await press('isComposing: false')).toEqual([true, '']);
    expect(await data(page, 'skills')).toBe('にほん');
    await page.evaluate(
      `(() => { const i = document.querySelector('[data-tk=input]'); i.value = 'a,'; i.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true })); window.kept = i.value; i.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); })()`,
    );
    expect([await page.evaluate('kept'), await data(page, 'skills')]).toEqual(['a,', 'にほん|a']);
    await page.close();
  });

  test.concurrent('required tags are satisfied by a tag, not by text left in the input', async ({ expect }) => {
    const page = await open(browser, form(field('Skills', tags('required'))));
    await start(page, `{ field: { message: (c) => (c.validity.valueMissing ? 'Add one' : '') } }`);
    await page.locator('#send').click();
    expect([await error(page).textContent(), await page.evaluate('window.sent')]).toEqual(['Add one', undefined]);
    await page.keyboard.type('Go,');
    expect(await error(page).isVisible()).toBe(false);
    await page.locator('#send').click();
    expect(await page.evaluate('window.sent')).toBe(1);
    await page.getByRole('textbox', { name: 'Skills' }).press('Backspace');
    expect(await error(page).textContent()).toBe('Add one');
    await page.close();
  });

  test.concurrent('a refused change leaves the tags as they were', async ({ expect }) => {
    const page = await open(browser, form(field('Skills', tags('value="React"'))));
    await start(page);
    await page.evaluate(`f.addEventListener('tk-tags', (e) => { window.asked = e.detail; e.preventDefault(); })`);
    await page.getByRole('textbox', { name: 'Skills' }).press('Backspace');
    expect(await page.evaluate('asked')).toEqual({ values: [], from: ['React'] });
    expect(await data(page, 'skills')).toBe('React');
    await page.evaluate(`UI.tags('[data-tk=tags]').replace(['One, two', 'Three'])`);
    expect(await data(page, 'skills')).toBe('One, two|Three');
    await page.close();
  });

  test.concurrent(
    'the search clears from the button and Escape, an empty one lets Escape through',
    async ({ expect }) => {
      const page = await open(browser, form(field('Find', search)));
      await start(page, '{ search: { onClear: () => (window.cleared = (window.cleared ?? 0) + 1) } }');
      await page.evaluate(
        `window.escapes = 0; document.addEventListener('keydown', (e) => { if (e.key === 'Escape') escapes++; })`,
      );
      const input = page.getByRole('searchbox', { name: 'Find' });
      const clear = page.getByLabel('Clear');
      await clear.click();
      expect([await input.inputValue(), await clear.isVisible(), await page.evaluate('cleared')]).toEqual([
        '',
        false,
        1,
      ]);
      expect(await page.evaluate(`document.activeElement.type`)).toBe('search');
      await page.keyboard.type('wall');
      expect(await clear.isVisible()).toBe(true);
      await page.keyboard.press('Escape');
      expect([await input.inputValue(), await page.evaluate('escapes'), await page.evaluate('heard.at(-1)')]).toEqual([
        '',
        0,
        'change ',
      ]);
      await page.keyboard.press('Escape');
      expect(await page.evaluate('[escapes, cleared]')).toEqual([1, 2]);
      await page.evaluate(`document.querySelector('input').value = 'again'`);
      expect(await clear.isVisible()).toBe(true);
      await restores(page);
      await page.close();
    },
  );

  test.concurrent('Escape clears a search in a dialog before it closes the dialog', async ({ expect }) => {
    const page = await open(
      browser,
      `<dialog id="d" data-tk="dialog"><div data-part="panel"><h2 data-part="title">Rooms</h2>${field('Find', search)}</div></dialog>`,
    );
    await page.evaluate(`UI.mount(); UI.dialog('#d').open()`);
    await page.getByRole('searchbox').press('Escape');
    expect(await page.evaluate(`[document.querySelector('input').value, d.open]`)).toEqual(['', true]);
    await page.keyboard.press('Escape');
    await expect.poll(() => page.evaluate('d.open')).toBe(false);
    await page.close();
  });

  test.concurrent('a part of a star is filled from the start of its own direction', async ({ expect }) => {
    const star = `<span data-tk="rating" role="img" aria-label="0.5 of 1" style="--tk-rating:0.5"><span data-part="star"></span></span>`;
    const page = await open(
      browser,
      `<div dir="rtl">${star}<div dir="ltr">${star}</div></div><p dir="rtl">${star}</p>`,
    );
    expect(
      await page.evaluate(
        `[...document.querySelectorAll('[data-part=star]')].map((e) => /to left|270deg/.test(getComputedStyle(e, '::after').backgroundImage) ? 'left' : 'right')`,
      ),
    ).toEqual(['left', 'right', 'left']);
    await page.close();
  });

  test.concurrent('the rating is one radio group with a name, a hint and an error', async ({ expect }) => {
    const page = await open(browser, form(field('Taste', rating('required'))));
    await start(page, `{ field: { message: () => 'Rate it' } }`);
    await page.getByText('Taste').click();
    expect(await data(page, 'stars')).toBe('');
    await page.locator('#send').click();
    const group = page.getByRole('radiogroup', { name: 'Taste' });
    expect([await error(page).textContent(), await group.getAttribute('aria-invalid')]).toEqual(['Rate it', 'true']);
    expect(await page.evaluate(`document.activeElement.value`)).toBe('1');
    await page.getByLabel('3 of 5').click();
    expect([await data(page, 'stars'), await error(page).isVisible()]).toEqual(['3', false]);
    await page.keyboard.press('ArrowRight');
    expect(await data(page, 'stars')).toBe('4');
    expect(
      await page.evaluate(
        `[...document.querySelectorAll('[name=stars]')].map((e) => getComputedStyle(e, '::after').scale === '0' || e.matches(':not(:checked,:has(~ :checked))') ? 0 : 1).join('')`,
      ),
    ).toMatch(/0$/);
    await restores(page);
    await page.close();
  });

  test.concurrent('a file field lists the names of several files', async ({ expect }) => {
    const page = await open(browser, form(field('Photos', '<input type="file" data-tk="file" multiple required>')));
    await start(page, `{ field: { message: () => 'Choose' } }`);
    await page.locator('#send').click();
    expect(await error(page).isVisible()).toBe(true);
    const file = (n: string) => ({ name: n, mimeType: 'text/plain', buffer: Buffer.from(n) });
    await page.getByLabel('Photos').setInputFiles([file('a.txt'), file('b.txt')]);
    expect(await page.locator('[data-part="files"] li').allTextContents()).toEqual(['a.txt', 'b.txt']);
    expect(await error(page).isVisible()).toBe(false);
    await page.getByText('Reset').click();
    await expect.poll(() => page.locator('[data-part="files"]').isVisible()).toBe(false);
    await restores(page);
    await page.close();
  });

  test.concurrent('segments are radios with keys, a full target and one selected look', async ({ expect }) => {
    const page = await open(
      browser,
      `<form id="f"><fieldset data-tk="choices"><legend data-part="say">View</legend><div data-part="segments">${['day', 'week', 'month'].map((v) => `<label data-tk="choice"><input type="radio" data-tk="radio" name="view" value="${v}"${v === 'week' ? ' checked' : ''}><span>${v}</span></label>`).join('')}</div></fieldset></form>`,
    );
    await page.getByRole('radio', { name: 'week' }).press('ArrowRight');
    expect(await data(page, 'view')).toBe('month');
    await page.getByRole('radio', { name: 'day' }).click();
    expect(await data(page, 'view')).toBe('day');
    const heights = (await page.evaluate(
      `[...document.querySelectorAll('[data-tk=choice]')].map((e) => e.getBoundingClientRect().height)`,
    )) as number[];
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
    expect(await page.getByRole('group', { name: 'View' }).count()).toBe(1);
    await page.close();
  });
});
