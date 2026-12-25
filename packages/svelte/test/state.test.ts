import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { WATCH, frames, openScene, press, scenes } from './harness';
import { SCENES } from './scenes/index';

let script = '';
beforeAll(async () => {
  script = await scenes();
}, 60000);

const WALL = '[data-wall][data-ready]';
const READY: Readonly<Record<string, string>> = {
  app: WALL,
  board: WALL,
  bound: WALL,
  parts: '[data-tk="bars"][data-live]',
  plain: WALL,
  sized: WALL,
  slots: WALL,
  wrapped: WALL,
};

describe.each(BROWSERS)('state in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const openBound = async () => {
    const { page, problems } = await openScene(browser, script, 'bound');
    await page.waitForSelector('[data-wall][data-ready]');
    const state = async (key: string) => JSON.parse((await page.locator('#state').textContent())!)[key] as unknown;
    return { page, problems, state };
  };

  test('what the user does reaches every bound value', async () => {
    const { page, problems, state } = await openBound();
    const becomes = (key: string, value: unknown) => expect.poll(() => state(key)).toEqual(value);
    await page.getByLabel('Text').fill('typed');
    await becomes('text', 'typed');
    await page.getByLabel('Note').fill('noted');
    await becomes('note', 'noted');
    await page.getByLabel('Query').fill('asked');
    await becomes('query', 'asked');
    await press(page, 'Clear');
    await becomes('query', '');
    await page.getByLabel('Room').selectOption('study');
    await becomes('room', 'study');
    await page.getByLabel('Level').press('ArrowRight');
    await becomes('level', 21);
    await press(page, 'Increase');
    await becomes('guests', 2);
    await page.getByLabel('From').press('ArrowRight');
    await becomes('pay', [21, 80]);
    await page.getByRole('textbox', { name: 'Tags' }).fill('y');
    await page.keyboard.press('Enter');
    await becomes('tags', ['x', 'y']);
    await page.getByLabel('4 of 5').click();
    await becomes('stars', 4);
    await page.getByLabel('Photo').setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('a') });
    await becomes('files', 1);
    expect(await page.getByLabel('Done').evaluate((el) => (el as HTMLInputElement).indeterminate)).toBe(true);
    await page.getByLabel('Done').click();
    await becomes('done', true);
    await becomes('some', false);
    await page.getByLabel('Task').click();
    await becomes('task', true);
    await page.getByRole('switch').click();
    await becomes('on', true);
    await page.getByLabel('Wide').click();
    await becomes('seam', 'wide');
    await page.getByText('More', { exact: true }).click();
    await becomes('more', true);
    await press(page, 'Menu');
    await becomes('menu', true);
    await page.getByRole('menuitemcheckbox').click();
    await becomes('grid', true);
    await becomes('menu', false);
    await press(page, 'Popover');
    await becomes('popover', true);
    await page.keyboard.press('Escape');
    await becomes('popover', false);
    await page.getByRole('tab', { name: 'Two' }).click();
    await becomes('tab', 'two');
    await page.locator('[data-tile="a"]').focus();
    await page.keyboard.press('ArrowRight');
    await becomes('order', ['b', 'a']);
    await page.keyboard.press('Shift+ArrowRight');
    await becomes('sizes', { a: { w: 2, h: 1 } });
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a listener already sees the bound value', async () => {
    const { page, problems, log } = await openScene(browser, script, 'heard');
    await page.getByLabel('Text').fill('a');
    await page.getByLabel('Note').fill('b');
    await page.getByLabel('Query').fill('c');
    await press(page, 'Clear');
    await page.getByLabel('Room').selectOption('study');
    await page.getByLabel('Level').press('ArrowRight');
    await press(page, 'Increase');
    await page.getByLabel('Done').click();
    await page.getByLabel('On', { exact: true }).click();
    await page.getByLabel('Wide').click();
    expect(await log()).toEqual([
      'text a',
      'note b',
      'query c',
      'query ',
      'clear ',
      'room study',
      'level 21',
      'guests 2',
      'done true false',
      'on true',
      'seam wide',
    ]);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('what the app sets reaches every control', async () => {
    const { page, problems } = await openBound();
    await page.evaluate(`set({ text: 'A', note: 'B', query: 'C', room: 'study', level: 60, guests: null, pay: [30, 40],
      tags: ['z'], stars: 3, done: true, some: false, task: true, on: true, seam: 'wide', grid: true, more: true,
      tab: 'two', order: ['b', 'a'], sizes: { b: { w: 2, h: 1 } } })`);
    const values = ['Text', 'Note', 'Query', 'Room', 'Level', 'Guests', 'From', 'To'];
    expect(await Promise.all(values.map((label) => page.getByLabel(label, { exact: true }).inputValue()))).toEqual([
      'A',
      'B',
      'C',
      'study',
      '60',
      '',
      '30',
      '40',
    ]);
    expect(await page.locator('[data-tk="tags"]').textContent()).toContain('z');
    expect(await page.locator('[data-tk="rating"] :checked').getAttribute('value')).toBe('3');
    for (const label of ['Done', 'Task', 'On', 'Wide'])
      expect(await page.getByLabel(label, { exact: true }).isChecked()).toBe(true);
    expect(await page.locator('[role="menuitemcheckbox"]').getAttribute('aria-checked')).toBe('true');
    expect(await page.locator('details').evaluate((el) => (el as HTMLDetailsElement).open)).toBe(true);
    await page.getByRole('button', { name: 'Popover' }).scrollIntoViewIfNeeded();
    await page.evaluate('set({ popover: true })');
    expect(await page.getByRole('group', { name: 'Popover' }).isVisible()).toBe(true);
    expect(await page.getByRole('tab', { name: 'Two' }).getAttribute('aria-selected')).toBe('true');
    expect(
      await page.evaluate(`[...document.querySelectorAll('[data-wall]>[data-tile]')].map((e) => e.dataset.tile)`),
    ).toEqual(['b', 'a']);
    await page.evaluate(`set({ popover: false, menu: true })`);
    expect(await page.getByRole('menu').isVisible()).toBe(true);
    expect(await page.getByRole('group', { name: 'Popover' }).isVisible()).toBe(false);
    expect(problems).toEqual([]);
    await page.close();
  });

  const openHeld = async () => {
    const opened = await openScene(browser, script, 'held');
    const { page } = opened;
    await page.waitForSelector('[data-tk="donut"][data-live]');
    return {
      ...opened,
      state: async (key: string) => JSON.parse((await page.locator('#state').textContent())!)[key] as unknown,
      data: (key: string) =>
        page.evaluate(`new FormData(document.getElementById('form')).getAll(${JSON.stringify(key)}).join()`),
    };
  };

  test('a refused choice goes back in a select and in a group of radios', async () => {
    const { page, problems, state, data } = await openHeld();
    await page.getByLabel('Room', { exact: true }).selectOption('hall');
    await expect.poll(() => data('room')).toBe('attic');
    await page.getByLabel('Rooms').selectOption(['hall']);
    await expect.poll(() => data('rooms')).toBe('attic,yard');
    await page.getByLabel('thin').click();
    await expect.poll(() => data('seam')).toBe('wide');
    expect([await state('room'), await state('rooms'), await state('seam')]).toEqual([
      'attic',
      ['attic', 'yard'],
      'wide',
    ]);
    await page.evaluate('set({ isRefused: false })');
    await page.getByLabel('Room', { exact: true }).selectOption('hall');
    await expect.poll(() => state('room')).toBe('hall');
    await page.getByLabel('Rooms').selectOption(['hall']);
    await expect.poll(() => state('rooms')).toEqual(['hall']);
    await page.getByLabel('Look b').click();
    await page.getByLabel('thin').click();
    await expect.poll(() => state('seam')).toBe('thin');
    await frames(page);
    expect([await data('room'), await data('rooms'), await data('seam'), await data('look')]).toEqual([
      'hall',
      'hall',
      'thin',
      'b',
    ]);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a slider takes its value again when the limits let it', async () => {
    const { page, problems, state } = await openHeld();
    const level = page.getByLabel('Level');
    const text = page.locator('[data-tk="field"]', { has: level }).locator('output');
    const seen = async () => [await level.inputValue(), await text.textContent(), await state('level')];
    expect(await level.inputValue()).toBe('100');
    await page.evaluate('set({ max: 200 })');
    await expect.poll(seen).toEqual(['150', '150', 150]);
    await page.evaluate('set({ step: 40 })');
    await expect.poll(() => level.inputValue()).toBe('160');
    await page.evaluate('set({ step: 5 })');
    await expect.poll(seen).toEqual(['150', '150', 150]);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a reset gives a bound slider a number', async () => {
    const { page, problems, state, data } = await openHeld();
    for (const label of ['First', 'Free', 'Kept']) await page.getByLabel(label).press('End');
    await expect
      .poll(async () => [await state('first'), await state('free'), await state('kept')])
      .toEqual([100, 100, 30]);
    await press(page, 'Reset');
    await expect
      .poll(async () => [await state('first'), await state('free'), await state('kept')])
      .toEqual([20, 50, 30]);
    await frames(page);
    expect([await data('first'), await data('free'), await data('kept')]).toEqual(['20', '50', '30']);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a chosen slice reaches the bound value before the listener', async () => {
    const { page, problems, log, state } = await openHeld();
    await page.locator('[data-tk="donut"]').getByRole('button', { name: /Food/ }).click();
    await expect.poll(() => state('picked')).toBe(1);
    expect(await log()).toEqual(['1 1']);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a reset form shows its first values', async () => {
    const { page, problems } = await openScene(browser, script, 'resets');
    await page.waitForSelector('[data-tk="tags"][data-live]');
    const data = () => page.evaluate(`new URLSearchParams(new FormData(document.getElementById('form'))).toString()`);
    const first = await data();
    expect(first).toBe(
      'text=a&note=b&query=c&room=study&level=20&guests=2&pay=20&pay=80&stars=2&done=yes&seam=thin&tags=x',
    );
    await page.getByLabel('Text').fill('1');
    await page.getByLabel('Note').fill('1');
    await press(page, 'Clear');
    await page.getByLabel('Room').selectOption('hall');
    await page.getByLabel('Level').press('End');
    await press(page, 'Increase');
    await page.getByLabel('From').press('Home');
    await page.getByRole('textbox', { name: 'Tags' }).fill('y');
    await page.keyboard.press('Enter');
    await page.getByLabel('4 of 5').click();
    await page.getByLabel('Done').click();
    await page.getByLabel('Wide').click();
    await expect
      .poll(data)
      .toBe('text=1&note=1&query=&room=hall&level=100&guests=3&pay=0&pay=80&stars=4&seam=wide&tags=x&tags=y');
    await press(page, 'Reset');
    await expect.poll(data).toBe(first);
    expect(problems).toEqual([]);
    await page.close();
  });

  test.each(
    Object.keys(SCENES)
      .filter((story) => story !== 'doubled')
      .flatMap((story) => [false, true].map((fresh) => [story, fresh ? 'mounts' : 'hydrates', fresh] as const)),
  )('the scene %s %s quietly and leaves nothing behind', async (story, _, fresh) => {
    const { page, problems } = await openScene(browser, WATCH + script, story, { fresh });
    if (story in READY) await page.waitForSelector(READY[story]!);
    await page.evaluate('unmount()');
    expect(await page.evaluate(`document.getElementById('app').innerHTML`)).toBe('');
    expect(await page.locator('[data-tk],[data-tile],[aria-live]').count()).toBe(0);
    expect(await page.evaluate('left()')).toEqual({});
    expect(problems).toEqual([]);
    await page.close();
  });

  test('widgets take new options without being made again', async () => {
    const { page, problems } = await openScene(browser, script, 'parts');
    await page.waitForSelector('[data-tk="bars"][data-live]');
    const own = `[...document.querySelectorAll('[data-part="count"],[role="tab"],[data-tk="bars"] [data-part="plot"]')]`;
    await page.evaluate(`window.first = ${own}`);
    await page.evaluate(`set({ max: 9, look: 'rows', manual: true, locale: 'en', format: false, round: 1 })`);
    expect(await page.evaluate(`${own}.map((el, i) => el === first[i])`)).toEqual([true, true, true, true]);
    expect(await page.locator('[data-part="count"]').textContent()).toBe('2 characters left');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a tile keeps its slot inside a wall', async () => {
    const { page, problems } = await openScene(browser, script, 'slots');
    await page.waitForSelector('[data-wall][data-ready]');
    expect(await page.locator('[data-tile="a"][data-slot="left"]').textContent()).toBe('first');
    expect(await page.locator('[data-tile]').count()).toBe(2);
    expect(problems).toEqual([]);
    await page.close();
  });
});
