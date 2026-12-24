import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { Controls } from './controls.scenes';
import { bundle, load, render } from './harness';

vi.setConfig({ testTimeout: 30000 });

let script = '';
beforeAll(async () => {
  script = await bundle('./controls.client.ts');
}, 60000);

test('the server prints values, names and links without a script', async () => {
  const { body } = await render(Controls);
  expect(body).toContain('20 k – 80 k');
  expect(body).toContain('--_lo:0.2;--_hi:0.8');
  expect(body).toMatch(/<div(?=[^>]*role="radiogroup")[^>]*data-tk="rating"/);
  expect(body).toContain('aria-label="Rated 3.5"');
  expect(body).toContain('value="React, Salt, sea"');
});

describe.each(BROWSERS)('controls in Vue in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const open = async () => {
    const { page, problems, log } = await load(browser, script, await render(Controls));
    await page.waitForSelector('[data-tk="tags"][data-live]');
    const data = (key: string) =>
      page.evaluate(`new FormData(document.getElementById('form')).getAll('${key}').join('|')`);
    const last = async () => (await log()).at(-1);
    return { page, problems, log, data, last };
  };

  test('changes reach the parent and come back as values', async () => {
    const { page, problems, data, last } = await open();
    await page.getByLabel('Increase').click();
    expect(await last()).toBe('guests 3');
    const guests = page.getByRole('spinbutton', { name: 'Guests' });
    await guests.fill('');
    expect(await last()).toBe('guests null');
    await guests.fill('9');
    await expect.poll(() => page.getByLabel('Increase').getAttribute('aria-disabled')).toBe('true');

    await page.getByLabel('From').press('End');
    expect([await last(), await data('pay')]).toEqual(['pay [70,80]', '70|80']);
    expect(await page.locator('output').textContent()).toBe('70 k – 80 k');

    const skills = page.getByRole('textbox', { name: 'Skills' });
    expect(await data('skills')).toBe('React|Salt, sea');
    await skills.fill('Go');
    await skills.press('Enter');
    await expect.poll(() => data('skills')).toBe('React|Salt, sea|Go');
    expect(await page.locator('[data-part="say"]').first().textContent()).toBe('Added: Go');
    await page.evaluate(`set({ skills: ['Rust'] })`);
    expect(await data('skills')).toBe('Rust');

    await page.getByLabel('Clear').click();
    expect(await last()).toBe('query ""');
    expect(await page.getByRole('searchbox').inputValue()).toBe('');

    await page.locator('label', { hasText: 'Taste' }).click();
    expect(await last()).toBe('query ""');
    await page.getByLabel('4 of 5').click();
    expect(await last()).toBe('stars 4');
    await page.getByLabel('No rating').click();
    expect(await last()).toBe('stars 0');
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
    expect(await log()).toEqual(['guests 3', 'pay [25,80]', 'skills ["React"]', 'query ""', 'stars 4']);
    expect(await page.getByRole('spinbutton').inputValue()).toBe('2');
    expect([await data('pay'), await data('skills')]).toEqual(['20|80', 'React|Salt, sea']);
    expect(await page.getByRole('searchbox').inputValue()).toBe('tiles');
    expect(await page.locator('[data-tk="rating"] :checked').getAttribute('value')).toBe('0');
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
    expect([await data('skills'), await data('known')]).toEqual(['', 'React|Salt, sea']);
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
});
