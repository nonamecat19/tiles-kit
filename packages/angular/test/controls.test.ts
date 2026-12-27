import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { bundle, load, press } from './harness';

let script = '';
beforeAll(async () => {
  script = await bundle('./controls.client.ts');
}, 60000);

describe.each(BROWSERS)('controls in Angular in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const open = async () => {
    const { page, problems, log } = await load(browser, script, { story: 'controls' });
    await page.waitForSelector('[data-tk="tags"][data-live]');
    const data = (key: string) =>
      page.evaluate(`new FormData(document.getElementById('form')).getAll('${key}').join('|')`);
    const last = async () => (await log()).at(-1);
    return { page, problems, log, data, last };
  };

  test('changes reach the parent and come back as values', async () => {
    const { page, problems, data, last } = await open();
    await page.getByLabel('Increase').click();
    await expect.poll(last).toBe('guests 3');
    const guests = page.getByRole('spinbutton', { name: 'Guests' });
    await guests.fill('');
    await expect.poll(last).toBe('guests null');
    await guests.fill('9');
    await expect.poll(() => page.getByLabel('Increase').getAttribute('aria-disabled')).toBe('true');

    await page.getByLabel('From').press('End');
    await expect.poll(async () => [await last(), await data('pay')]).toEqual(['pay [70,80]', '70|80']);
    await expect.poll(() => page.locator('output').textContent()).toBe('70 k – 80 k');

    const skills = page.getByRole('textbox', { name: 'Skills' });
    expect(await data('skills')).toBe('Angular|Salt, sea');
    await skills.fill('Go');
    await skills.press('Enter');
    await expect.poll(() => data('skills')).toBe('Angular|Salt, sea|Go');
    expect(await page.locator('[data-part="say"]').first().textContent()).toBe('Added: Go');
    await page.evaluate(`set({ skills: ['Rust'] })`);
    expect(await data('skills')).toBe('Rust');

    await page.getByLabel('Clear').click();
    await expect.poll(last).toBe('cleared');
    await expect.poll(() => page.getByRole('searchbox').inputValue()).toBe('');

    await page.locator('label', { hasText: 'Taste' }).click();
    await expect.poll(last).toBe('cleared');
    await page.getByLabel('4 of 5').click();
    await expect.poll(last).toBe('stars 4');
    await page.getByLabel('No rating').click();
    await expect.poll(last).toBe('stars 0');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a parent that keeps its values keeps the controls', async () => {
    const { page, problems, log, data } = await open();
    await page.evaluate('set({ refuse: true })');
    await page.getByLabel('Increase').click();
    await page.getByLabel('From').press('ArrowRight');
    await page.getByRole('textbox', { name: 'Skills' }).press('Backspace');
    await page.getByLabel('Clear').click();
    await page.getByLabel('4 of 5').click();
    expect(await log()).toEqual(['guests 3', 'pay [25,80]', 'skills ["Angular"]', 'query ""', 'cleared', 'stars 4']);
    await expect.poll(() => page.getByRole('spinbutton').inputValue()).toBe('2');
    await expect.poll(async () => [await data('pay'), await data('skills')]).toEqual(['20|80', 'Angular|Salt, sea']);
    await expect.poll(() => page.getByRole('searchbox').inputValue()).toBe('tiles');
    await expect
      .poll(() =>
        page
          .locator('[data-tk="rating"] input')
          .evaluateAll((all) => all.findIndex((one) => (one as HTMLInputElement).checked)),
      )
      .toBe(0);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('uncontrolled tags survive a new name and give the form their values', async () => {
    const { page, problems, data, last } = await open();
    const rooms = page.getByRole('textbox', { name: 'Rooms' });
    await rooms.fill('Attic, Yard');
    await rooms.press('Tab');
    await expect.poll(last).toBe('rooms Hall,Attic,Yard');
    expect(await data('rooms')).toBe('Hall|Attic|Yard');
    await page.evaluate(`set({ name: 'known' })`);
    expect([await data('skills'), await data('known')]).toEqual(['', 'Angular|Salt, sea']);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('every control shows the hint and the error of its field', async () => {
    const { page, problems } = await open();
    await page.evaluate(`set({ error: 'Wrong' })`);
    const seen = await page.evaluate(`[...document.querySelectorAll('[data-tk=field]')].map((f) => {
      const holder = f.querySelector('[data-tk=rating],[data-tk=range]') ?? f.querySelector('input[data-tk]');
      const bad = f.querySelector('[aria-invalid=true]');
      const text = (holder.getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id)?.dataset.part).join();
      const error = [...f.children].find((e) => e.dataset.part === 'error');
      return [f.querySelector('label').textContent, text, Boolean(bad), getComputedStyle(error).display].join(' ');
    })`);
    expect(seen).toEqual([
      'Guests hint,error true block',
      'Pay hint,error true block',
      'Skills hint,error true block',
      'Rooms hint false none',
      'Find hint,error true block',
      'Taste hint,error true block',
      'Photos hint,error true block',
    ]);
    expect(await page.getByRole('radiogroup', { name: 'Taste' }).count()).toBe(1);
    expect(await page.getByRole('group', { name: 'Pay' }).count()).toBe(1);
    expect(problems).toEqual([]);
    await page.close();
  });

  const show = async (story: string) => {
    const opened = await load(browser, script, { story });
    await opened.page.waitForSelector('[data-tk="field"] [data-part="error"][aria-live]', { state: 'attached' });
    return opened;
  };

  test('a form: errors, two-way text, slider, textarea, select and toggles', async () => {
    const { page, problems, log } = await show('form');
    const input = page.getByLabel('Name', { exact: true });
    const error = page.locator('#form [data-part="error"]').first();
    const state = () => page.locator('#state').textContent();
    expect(await page.getByLabel('Room', { exact: true }).inputValue()).toBe('kitchen');
    await press(page, 'Send');
    expect(await input.getAttribute('aria-invalid')).toBe('true');
    expect(await error.textContent()).not.toBe('');
    await input.fill('taken');
    expect(await error.textContent()).toBe('');
    for (let i = 0; i < 2; i++) {
      await press(page, 'Send');
      await expect.poll(() => error.textContent()).toBe('This name is taken');
      await page.getByText('Pick again').waitFor();
      expect(await page.locator('[name="seam"][aria-invalid="true"]').count()).toBe(2);
      await input.fill('other');
      expect(await error.textContent()).toBe('');
      await input.fill('taken');
    }
    await input.fill('free');
    await expect.poll(state).toBe('free|kitchen|thin|false|0');
    await press(page, 'Send');
    expect(await log()).toEqual(['submit taken', 'submit taken', 'submit free']);
    await expect.poll(() => page.getByText('Pick again').count()).toBe(0);

    const slider = page.getByRole('slider');
    const shown = page.locator('output[data-part="value"]');
    expect(await shown.textContent()).toBe('40 of 100');
    await slider.focus();
    await page.keyboard.press('End');
    await expect.poll(() => slider.inputValue()).toBe('80');
    await expect.poll(() => slider.getAttribute('aria-valuetext')).toBe('80 of 100');
    await expect.poll(() => shown.textContent()).toBe('80 of 100');
    expect(await slider.evaluate((e) => (e as HTMLInputElement).list?.options.length)).toBe(2);
    await press(page, 'fill');
    await expect.poll(() => shown.textContent()).toBe('10 of 100');
    expect(await slider.evaluate((e) => (e as HTMLElement).style.getPropertyValue('--_v'))).toBe('0.1');
    const count = page.locator('[data-part="count"]');
    await expect.poll(() => count.textContent()).toBe('1 character left');
    await page.getByLabel('Note', { exact: true }).fill('much too long');
    expect(await count.textContent()).toBe('3 characters too many');
    await page.getByLabel('Note', { exact: true }).blur();
    await press(page, 'no count');
    await expect.poll(() => count.count()).toBe(0);

    const password = page.getByLabel('Password');
    await press(page, 'Show');
    expect(await password.getAttribute('type')).toBe('text');
    expect(await page.getByLabel('All rooms').evaluate((e) => (e as HTMLInputElement).indeterminate)).toBe(true);
    await page.getByText('Snap').click();
    await page.getByLabel('Room', { exact: true }).selectOption('hall');
    await page.getByLabel('Wide').check();
    await input.press('End');
    await input.press('a');
    await expect.poll(state).toBe('freea|hall|wide|true|2');
    await press(page, 'keep seam');
    await page.getByText('Thin', { exact: true }).click();
    await expect.poll(() => page.getByLabel('Wide').isChecked()).toBe(true);
    expect(await page.getByLabel('Thin').isChecked()).toBe(false);
    expect((await log()).slice(3)).toEqual(['seam wide', 'seam thin']);
    expect(await input.getAttribute('autocomplete')).toBe('name');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('hint, error and tooltip stay linked to the control, and a removed option goes back', async () => {
    const { page, problems } = await show('described');
    const linked = (test: string) =>
      page.locator(`[data-test="${test}"]`).evaluate((el) =>
        (el.getAttribute('aria-describedby') ?? '')
          .split(' ')
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent?.trim() ?? 'nothing')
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

    const api = () => page.locator('#api').textContent();
    expect(await api()).toBe('one');
    await page.evaluate(`set({ control: 'two' })`);
    expect(await api()).toBe('two');
    expect(await page.locator('[data-test="two"]').getAttribute('aria-invalid')).toBe('true');
    await page.evaluate(`set({ control: 'none' })`);
    expect(await api()).toBe('none');
    await page.evaluate('set({ error: null })');
    expect([await linked('hinted'), await linked('tipped')]).toEqual([[], ['Help', 'tip']]);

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
    expect(await page.locator('#alone').inputValue()).toBe('150');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a slider and a range take their value again when the limits let them', async () => {
    const { page, problems } = await load(browser, script, { story: 'limits' });
    const shown = () =>
      page.evaluate(`[...document.querySelectorAll('[data-tk="field"]')].map((field) =>
        [...field.querySelectorAll('input')].map((one) => one.value).join() + ' ' + field.querySelector('output').textContent)`);
    const values = () => page.locator('input').evaluateAll((all) => all.map((one) => (one as HTMLInputElement).value));
    await expect.poll(values).toEqual(['100', '20', '100', '100', '20', '100']);
    await page.evaluate('set({ max: 200 })');
    await expect.poll(shown).toEqual(['150 150', '20,180 20 – 180', '150 150', '20,180 20 – 180']);
    await page.evaluate('set({ step: 40 })');
    await expect.poll(async () => (await values()).slice(0, 3)).toEqual(['160', '40', '200']);
    await page.evaluate('set({ step: 5 })');
    await expect.poll(shown).toEqual(['150 150', '20,180 20 – 180', '150 150', '20,180 20 – 180']);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a reset of the form leaves the controls at what the app has', async () => {
    const { page, problems } = await load(browser, script, { story: 'resets' });
    const data = () => page.evaluate(`new URLSearchParams(new FormData(document.getElementById('form'))).toString()`);
    const looks = () =>
      page.evaluate(`[document.querySelector('[data-part="count"]').textContent, document.querySelector('output').textContent,
        document.querySelector('[data-part="more"]').getAttribute('aria-disabled'), document.querySelector('[data-part="clear"]').hidden]`);
    const filled =
      'name=Eve&note=long&room=kitchen&level=100&pay=30&pay=70&guests=3&stars=5&query=wall&agree=on&seam=wide&snap=on&free=';
    await page.evaluate('set(FILLED)');
    await expect.poll(data).toBe(filled);
    await page.locator('[name="free"]').fill('typed');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(data).toBe(filled);
    await expect.poll(looks).toEqual(['5 characters left', '100', 'true', false]);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('two controls with one id in a Field are an error', async () => {
    const { page, problems } = await load(browser, script, { story: 'doubled', isBroken: true });
    await expect
      .poll(() => problems.join())
      .toContain('tiles-kit: a Field holds one control; give the second one its own id');
    await page.close();
  });
});
