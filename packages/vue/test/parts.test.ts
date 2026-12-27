import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { bundle, load, press, render } from './harness';
import type { Opened } from './harness';
import { Scene } from './scenes';

const TEN_FRAMES = '(async () => { for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame); })()';

let script = '';
beforeAll(async () => {
  script = await bundle('./scenes.client.ts');
}, 60000);

test('the server prints a number only when its language is certain', async () => {
  const { body } = await render(Scene, { name: 'parts' });
  expect(body).toMatch(/<span data-part="value">50,0\s%<\/span><progress/);
  expect(body).toMatch(/aria-valuenow="3" style="--tk-progress:0.75;"><span data-part="value">3 of 4<\/span>/);
  expect(body).toMatch(/Unknown language<\/label><span data-part="value"><\/span><progress/);
  expect(body).toContain('20 dB');
  expect(body).toContain('--_v:0.2');
});

describe.each(BROWSERS)('widgets in Vue in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const open = async (story = 'parts'): Promise<Opened> =>
    load(browser, script, await render(Scene, { name: story }), { data: { story } });
  const ready = async () => {
    const opened = await open();
    await opened.page.waitForSelector('[data-tk="bars"][data-live]');
    return opened;
  };

  test('a removed option goes back to its default', async () => {
    const { page, problems, log } = await ready();
    const count = page.locator('[data-part="count"]');
    expect(await count.textContent()).toBe('2 characters too many');
    await page.evaluate('set({ max: 20 })');
    expect(await count.textContent()).toBe('13 characters left');
    await page.evaluate('set({ max: undefined })');
    expect(await count.textContent()).toBe('7 characters');
    await page.evaluate('set({ count: false })');
    expect([await count.count(), await page.locator('[data-part="say"]').count()]).toEqual([0, 0]);

    const level = page.locator('#level');
    const shown = page.locator('output[data-part="value"]');
    expect([await shown.textContent(), await level.getAttribute('aria-valuetext')]).toEqual(['20 dB', '20 dB']);
    await page.evaluate('set({ format: false })');
    expect([await shown.textContent(), await level.getAttribute('aria-valuetext')]).toEqual(['20', null]);

    const done = page.locator('[data-tk="measure"] [data-part="value"]').first();
    expect((await done.textContent())!.replace(/\s/, ' ')).toBe('50,0 %');
    await page.evaluate('set({ locale: undefined })');
    expect(await done.textContent()).toBe('50.0%');
    await page.evaluate('set({ value: null })');
    expect(await done.textContent()).toBe('Waiting');
    await page.evaluate('set({ waiting: undefined })');
    expect(await done.textContent()).toBe('');
    await page.evaluate(`set({ value: 0.25, locale: 'de' })`);
    expect((await done.textContent())!.replace(/\s/, ' ')).toBe('25,0 %');

    const chart = page.locator('[data-tk="bars"]');
    await chart.locator('[data-part="hit"]').nth(1).click();
    expect(await log()).toEqual(['day tu']);
    await page.evaluate(`set({ look: 'rows' })`);
    expect(await chart.getAttribute('data-look')).toBe('rows');
    await page.evaluate(`set({ look: undefined, select: false })`);
    expect(await chart.getAttribute('data-look')).toBe(null);
    expect(await chart.locator('[data-part="hit"]').count()).toBe(0);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a dialog whose parent keeps it open, and dismiss changed while open', async () => {
    const { page, problems, log } = await ready();
    const isOpen = () => page.evaluate('box.isOpen');
    await page.evaluate('set({ round: 1, dialog: true })');
    expect(await isOpen()).toBe(true);
    await page.evaluate(`window.closes = 0; box.element.addEventListener('close', () => closes++)`);
    await page.evaluate('set({ dismiss: false })');
    await page.mouse.click(5, 5);
    expect([await isOpen(), await page.evaluate('closes')]).toEqual([true, 0]);
    await page.evaluate('set({ dismiss: true, keep: true })');
    await page.keyboard.press('Escape');
    await expect.poll(log).toEqual(['close none']);
    await expect.poll(isOpen).toBe(true);
    await page.evaluate('set({ dialog: false })');
    await expect.poll(isOpen).toBe(false);
    await page.evaluate('set({ dialog: true, keep: false, round: 2 })');
    expect(await isOpen()).toBe(true);
    await page.mouse.click(5, 5);
    await expect.poll(log).toEqual(['close none', 'close none']);
    await expect.poll(isOpen).toBe(false);
    await page.evaluate(TEN_FRAMES);
    expect(await log()).toHaveLength(2);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a field follows its control, a tooltip its trigger, notifications their place', async () => {
    const { page, problems, log } = await ready();
    const named = page.locator('[data-tk="field"]').first();
    expect(await page.evaluate('field.control.dataset.test')).toBe('one');
    await page.evaluate(`set({ control: 'other', round: 2 })`);
    expect(await page.evaluate('field.control.dataset.test')).toBe('two');
    await expect.poll(() => named.locator('[data-part="error"]').textContent()).toBe('Wrong');
    expect(await named.locator('input').getAttribute('aria-invalid')).toBe('true');
    await page.evaluate(`set({ control: 'none' })`);
    expect(await page.evaluate('field.control')).toBe(undefined);
    await page.evaluate(`set({ control: 'input' })`);
    expect(await page.evaluate('field.control.dataset.test')).toBe('one');

    await page.getByRole('button', { name: 'trigger' }).hover();
    await expect.poll(() => page.getByRole('tooltip').isVisible()).toBe(true);

    await press(page, 'notify');
    const note = page.locator('[data-tk="notification"]');
    expect([await note.count(), await note.getAttribute('data-tone')]).toEqual([1, 'a']);
    await page.evaluate(`set({ tone: 'b' })`);
    expect(await note.count()).toBe(1);
    await press(page, 'notify');
    expect(await note.last().getAttribute('data-tone')).toBe('b');
    expect(await log()).toEqual([]);
    await page.evaluate(`set({ place: 'top' })`);
    expect([await note.count(), await log()]).toEqual([0, ['note destroy', 'note destroy']]);
    await press(page, 'notify');
    expect(await page.locator('[data-tk="notifications"]').getAttribute('data-place')).toBe('top');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('manual tabs keep the choice, links go through the given component', async () => {
    const { page, problems, log } = await ready();
    await page.getByRole('tab', { name: 'y' }).click();
    expect(await log()).toEqual(['tab y']);
    await page.evaluate('set({ manual: true })');
    expect(await page.getByRole('tab', { name: 'y' }).getAttribute('aria-selected')).toBe('true');
    await page.keyboard.press('ArrowLeft');
    expect(await log()).toEqual(['tab y']);
    const link = page.getByRole('link', { name: 'linked' });
    expect(
      await link.evaluate((el) => ['data-router', 'data-tk', 'data-look', 'type'].map((key) => el.getAttribute(key))),
    ).toEqual(['', 'button', 'hot', null]);
    const row = page.getByRole('link', { name: 'row link' });
    expect(
      await row.evaluate((el) =>
        ['data-router', 'data-part', 'class', 'aria-current'].map((key) => el.getAttribute(key)),
      ),
    ).toEqual(['', 'row', 'mine', 'page']);
    expect(await page.locator('#off').isDisabled()).toBe(true);
    expect(await page.locator('#plain').evaluate((el) => el.localName)).toBe('li');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('hint, error and tooltip stay linked to the control when any of them changes', async () => {
    const { page, problems } = await open('described');
    const linked = (test: string) =>
      page.locator(`[data-test="${test}"]`).evaluate((el) =>
        (el.getAttribute('aria-describedby') ?? '')
          .split(' ')
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent ?? 'nothing')
          .sort(),
      );
    expect(await linked('hinted')).toEqual(['Bad']);
    expect(await linked('tipped')).toEqual(['Bad', 'Help', 'tip']);
    await page.evaluate(`set({ hint: 'Hint' })`);
    expect(await linked('hinted')).toEqual(['Bad', 'Hint']);
    await page.evaluate('set({ name: true })');
    expect(await linked('tipped')).toEqual(['Bad', 'Help']);
    await page.evaluate('set({ name: false })');
    expect(await linked('tipped')).toEqual(['Bad', 'Help', 'tip']);
    await page.evaluate('set({ hint: null })');
    expect(await linked('hinted')).toEqual(['Bad']);
    await page.evaluate('set({ error: null })');
    expect([await linked('hinted'), await linked('tipped')]).toEqual([[], ['Help', 'tip']]);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('two Notifications in one place share the region until the last one leaves', async () => {
    const { page, problems, log } = await open('shared');
    const region = page.locator('[data-tk="notifications"]');
    const look = async () => [
      await region.getAttribute('aria-label'),
      await page.locator('[data-tk="notification"]').count(),
    ];
    await press(page, 'one');
    await press(page, 'one');
    expect(await look()).toEqual(['First', 1]);
    await press(page, 'two');
    expect(await look()).toEqual(['First', 1]);
    await page.evaluate('set({ max: 2 })');
    expect(await look()).toEqual(['First', 2]);
    await page.evaluate(`set({ label: 'Changed' })`);
    expect(await look()).toEqual(['Changed', 2]);
    await page.evaluate('set({ two: false })');
    expect([await look(), await log()]).toEqual([['Changed', 2], []]);
    await page.evaluate('set({ max: 5 })');
    expect(await look()).toEqual(['Changed', 3]);
    await page.evaluate('set({ one: false })');
    expect(await region.count()).toBe(0);
    expect(await log()).toEqual(['one destroy', 'one destroy', 'two destroy']);
    await page.evaluate('set({ one: true, two: true })');
    await press(page, 'two');
    expect(await look()).toEqual(['Changed', 1]);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('an open dialog and an open menu come back open after KeepAlive put them away', async () => {
    const { page, problems, log } = await open('kept');
    await page.waitForSelector('[data-tk="menu"][data-live]', { state: 'attached' });
    const layers = () =>
      page.evaluate(
        `[document.querySelector('dialog')?.matches(':modal'), document.querySelector('[data-tk="menu"]')?.matches(':popover-open')]`,
      );
    const away = async (run: string) => {
      await page.evaluate('set({ on: false })');
      expect(await page.locator('dialog,[data-tk="menu"]').count()).toBe(0);
      await page.evaluate(run);
      await page.evaluate(TEN_FRAMES);
      await page.evaluate('set({ on: true })');
    };
    await page.evaluate('layers.open.value = true');
    await expect.poll(layers).toEqual([true, false]);
    await away('0');
    await expect.poll(layers).toEqual([true, false]);
    await away('layers.open.value = false');
    await expect.poll(layers).toEqual([false, false]);
    await away('layers.open.value = true');
    await expect.poll(layers).toEqual([true, false]);
    expect(await log()).toEqual([]);
    await page.keyboard.press('Escape');
    await expect.poll(log).toEqual(['dialog false']);
    await expect.poll(layers).toEqual([false, false]);

    await page.evaluate('layers.menu.value = true');
    await expect.poll(layers).toEqual([false, true]);
    await away('0');
    await expect.poll(layers).toEqual([false, true]);
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await log()).slice(1)).toEqual(['menu false']);
    await press(page, 'More');
    await expect.poll(layers).toEqual([false, true]);
    expect(problems).toEqual([]);
    await page.evaluate('unmount()');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a reset of the form leaves a textarea at its model', async () => {
    const { page, problems } = await open('resets');
    const note = page.getByRole('textbox', { name: 'Note' });
    const seen = async () => [await note.inputValue(), await page.locator('[data-part="count"]').textContent()];
    await press(page, 'Reset');
    await page.evaluate(TEN_FRAMES);
    expect(await seen()).toEqual(['start', '4 characters left']);
    await note.fill('typed in');
    await press(page, 'Reset');
    await page.evaluate(TEN_FRAMES);
    expect(await seen()).toEqual(['typed in', '1 character left']);
    await page.evaluate('set({ note: null })');
    await press(page, 'Reset');
    await page.evaluate(TEN_FRAMES);
    expect(await seen()).toEqual(['', '9 characters left']);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('two controls with one id in a Field are an error', async () => {
    const { page, problems } = await open('doubled');
    await expect
      .poll(() => problems.join())
      .toContain('tiles-kit: a Field holds one control; give the second one its own id');
    await page.close();
  });
});
