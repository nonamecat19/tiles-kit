import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { BROWSERS, inThemes, lowContrast, settle, useStage } from './harness';

const focused = (page: Page) => page.evaluate('document.activeElement?.getAttribute("aria-label")');
const press = async (page: Page, ...keys: string[]) => {
  for (const key of keys) {
    await page.keyboard.press(key);
    await settle(page);
  }
};

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, './calendar.scene.tsx');

  test('a grid of named days with one tab stop', async () => {
    const { page } = await stage.open('plain');
    expect(await page.getByRole('grid', { name: 'December 2026' }).count()).toBe(1);
    expect(await page.getByRole('columnheader').first().getAttribute('aria-label')).toBe('Monday');
    expect(await page.locator('[role=gridcell][aria-label]').count()).toBe(31);
    expect(await page.locator('[role=gridcell][tabindex="0"]').count()).toBe(1);
    expect(await page.getByRole('gridcell', { selected: true }).getAttribute('aria-label')).toMatch(
      /^Thursday,? 10 December 2026$/,
    );
    const box = (await page.getByRole('gridcell', { selected: true }).boundingBox())!;
    expect(box.height).toBe(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
    await page.close();
  });

  test('columns stay in line in every week', async () => {
    const { page } = await stage.open('plain');
    const lefts = (await page.evaluate(
      `[...document.querySelectorAll('[role=row]')].map((row) => [...row.children].map((cell) => Math.round(cell.getBoundingClientRect().left)).join())`,
    )) as string[];
    expect(new Set(lefts).size).toBe(1);
    await page.close();
  });

  test('a click picks, the arrows turn the month', async () => {
    const { page, log } = await stage.open('plain');
    await page.getByRole('button', { name: 'Next month' }).click();
    await page.getByRole('grid', { name: 'January 2027' }).waitFor();
    await page.getByRole('gridcell', { name: /31 January 2027/ }).click();
    await page.getByRole('button', { name: 'Next month' }).click();
    await page.getByRole('grid', { name: 'February 2027' }).waitFor();
    expect(await page.locator('[role=gridcell][tabindex="0"]').getAttribute('aria-label')).toMatch(/28 February 2027/);
    expect(await log()).toEqual(['2027-01-31']);
    await page.close();
  });

  test('keys walk over days, weeks, months and years', async () => {
    const { page, log } = await stage.open('plain');
    await page.locator('[role=gridcell][tabindex="0"]').focus();
    const steps: [string, RegExp][] = [
      ['ArrowRight', /11 December 2026/],
      ['ArrowDown', /18 December 2026/],
      ['Home', /14 December 2026/],
      ['End', /20 December 2026/],
      ['ArrowUp', /13 December 2026/],
      ['ArrowLeft', /12 December 2026/],
      ['PageDown', /12 January 2027/],
      ['PageUp', /12 December 2026/],
      ['Shift+PageDown', /12 December 2027/],
      ['Shift+PageUp', /12 December 2026/],
    ];
    for (const [key, name] of steps) {
      await press(page, key);
      expect(await focused(page), key).toMatch(name);
    }
    await press(page, 'Enter', 'ArrowRight', 'Space');
    expect(await log()).toEqual(['2026-12-12', '2026-12-13']);
    expect(await focused(page)).toMatch(/13 December 2026/);
    await page.close();
  });

  test('limits close days, months and arrows', async () => {
    const { page, log } = await stage.open('limits');
    expect(await page.getByRole('button', { name: 'Previous month', disabled: true }).count()).toBe(1);
    const closed = page.getByRole('gridcell', { name: /\b12 December 2026/ });
    expect(await closed.getAttribute('aria-disabled')).toBe('true');
    await closed.click({ force: true });
    await page.locator('[role=gridcell][tabindex="0"]').focus();
    await press(page, 'ArrowUp');
    expect(await focused(page)).toMatch(/7 December 2026/);
    await press(page, 'ArrowDown', 'ArrowLeft', 'ArrowLeft', 'Enter');
    expect(await focused(page)).toMatch(/\b12 December 2026/);
    await press(page, 'Shift+PageDown');
    expect(await focused(page)).toMatch(/15 January 2027/);
    expect(await page.getByRole('button', { name: 'Next month', disabled: true }).count()).toBe(1);
    expect(await log()).toEqual([]);
    await page.close();
  });

  test('a month and a year are chosen in three presses', async () => {
    const { page, log } = await stage.open('plain');
    await page.getByRole('button', { name: 'December 2026, Choose a month' }).click();
    await page.getByRole('button', { name: '2026, Choose a year' }).click();
    await page.getByRole('button', { name: 'Earlier years' }).click();
    await page.getByRole('gridcell', { name: '2016' }).click();
    await page.getByRole('gridcell', { name: 'February 2016' }).click();
    await settle(page);
    expect(await focused(page)).toMatch(/10 February 2016/);
    await page.getByRole('gridcell', { name: /29 February 2016/ }).click();
    expect(await log()).toEqual(['2016-02-29']);
    await page.getByRole('button', { name: /Choose a month/ }).click();
    await settle(page);
    expect(await focused(page)).toBe('February 2016');
    await press(page, 'ArrowDown', 'End');
    expect(await focused(page)).toBe('June 2016');
    await press(page, 'Escape');
    expect(await focused(page)).toMatch(/29 June 2016/);
    await page.close();
  });

  test('a leap day stays in February without a value from outside', async () => {
    const { page, log } = await stage.open('free');
    await page.locator('[role=gridcell][tabindex="0"]').focus();
    await press(page, 'Shift+PageDown', 'Enter');
    expect(await log()).toEqual(['2029-02-28']);
    expect(await page.getByRole('gridcell', { selected: true }).count()).toBe(1);
    await page.close();
  });

  test('today is marked for the eye and the ear', async () => {
    const { page } = await stage.open('today');
    const today = page.locator('[aria-current=date]');
    const now = await page.evaluate(
      'new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })',
    );
    expect(await today.getAttribute('aria-label')).toContain(now);
    await page.close();
  });

  test('the locale gives the names and the first day', async () => {
    for (const [scene, first, title] of [
      ['uk', 'Понеділок', /^Грудень 2026/],
      ['us', 'Sunday', /^December 2026$/],
    ] as const) {
      const { page } = await stage.open(scene);
      expect(await page.getByRole('columnheader').first().getAttribute('aria-label')).toBe(first);
      expect(await page.getByRole('grid').getAttribute('aria-label')).toMatch(title);
      await page.close();
    }
  });

  test('right to left turns the arrows', async () => {
    const { page } = await stage.open('plain', { dir: 'rtl' });
    await page.locator('[role=gridcell][tabindex="0"]').focus();
    await press(page, 'ArrowLeft');
    expect(await focused(page)).toMatch(/11 December 2026/);
    await page.close();
  });

  test('a calendar that is off takes nothing', async () => {
    const { page, log } = await stage.open('off');
    await page.getByRole('gridcell', { name: /20 December 2026/ }).click({ force: true });
    expect(await page.locator('#app [tabindex="0"]').count()).toBe(0);
    expect(await log()).toEqual([]);
    await page.close();
  });

  test('it fits 320 px', async () => {
    const { page } = await stage.open('uk', { width: 320 });
    expect(await page.evaluate('document.documentElement.scrollWidth')).toBe(320);
    await page.close();
  });

  test.runIf(name === 'chromium')(
    'the days are readable in every theme',
    async () => {
      const low = await inThemes(async (theme, mode) => {
        const spots: unknown[] = [];
        const { page } = await stage.open('gallery', { theme, mode, height: 1000 });
        for (const spot of await lowContrast(page)) spots.push([theme, mode, ...spot]);
        await page.close();
        return spots;
      });
      expect(low).toEqual([]);
    },
    90000,
  );
});
