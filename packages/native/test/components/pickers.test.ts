import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { BROWSERS, inThemes, lowContrast, settle, useStage } from './harness';

const focused = (page: Page) =>
  page.evaluate('document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent');
const press = async (page: Page, ...keys: string[]) => {
  for (const key of keys) {
    await page.keyboard.press(key);
    await settle(page);
  }
};

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, './pickers.scene.tsx');

  test('the field names and describes the control', async () => {
    const { page } = await stage.open('form');
    const due = page.getByRole('combobox', { name: 'Due date' });
    expect(await due.textContent()).toBe('10 Dec 2026');
    expect(await due.getAttribute('aria-expanded')).toBe('false');
    const hint = await due.getAttribute('aria-describedby');
    expect(await page.evaluate((id) => document.getElementById(id!)?.textContent, hint)).toBe('The last day to pay');
    const reminder = page.getByRole('combobox', { name: 'Reminder' });
    expect(await reminder.getAttribute('aria-invalid')).toBe('true');
    expect(await reminder.getAttribute('aria-required')).toBe('true');
    expect(await page.getByRole('combobox', { name: 'Closed', disabled: true }).count()).toBe(1);
    expect(await page.getByRole('combobox', { name: 'Birthday' }).textContent()).toBe('Choose a date');
    expect(await page.getByRole('button', { name: 'Clear Due date' }).count()).toBe(1);
    expect(await page.getByRole('button', { name: /Clear Reminder/ }).count()).toBe(0);
    await page.close();
  });

  test('a date is picked with the keys and focus comes back', async () => {
    const { page, log } = await stage.open('date');
    await press(page, 'Tab', 'Enter');
    expect(await page.getByRole('dialog', { name: 'Choose a date' }).count()).toBe(1);
    expect(await focused(page)).toMatch(/10 December 2026/);
    await press(page, 'ArrowDown', 'Enter');
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    await settle(page);
    expect(await log()).toEqual(['2026-12-17']);
    expect(await focused(page)).toBe('17 Dec 2026');
    await press(page, 'Space');
    expect(await focused(page)).toMatch(/17 December 2026/);
    await press(page, 'PageDown', 'Escape');
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    await settle(page);
    expect(await focused(page)).toBe('17 Dec 2026');
    expect(await log()).toEqual(['2026-12-17']);
    await page.close();
  });

  test('Escape in the list of months goes back to the days, not out', async () => {
    const { page } = await stage.open('date');
    await page.getByRole('combobox').click();
    await page.getByRole('button', { name: /Choose a month/ }).click();
    await settle(page);
    await press(page, 'Escape');
    expect(await page.getByRole('dialog').count()).toBe(1);
    expect(await focused(page)).toMatch(/10 December 2026/);
    await press(page, 'Escape');
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    await page.close();
  });

  test('clear empties the value and keeps the focus', async () => {
    const { page, log } = await stage.open('date');
    await page.getByRole('button', { name: 'Clear Due date' }).click();
    expect(await log()).toEqual(['empty']);
    expect(await page.getByRole('combobox').textContent()).toBe('Choose a date');
    expect(await focused(page)).toBe('Choose a date');
    expect(await page.getByRole('button').count()).toBe(0);
    await page.close();
  });

  test('a time is a draft until Done', async () => {
    const { page, log } = await stage.open('time');
    await page.getByRole('combobox', { name: 'Reminder' }).click();
    expect(await page.getByRole('listbox', { name: 'Hours' }).getByRole('option').count()).toBe(24);
    expect(await page.getByRole('listbox', { name: 'Minutes' }).getByRole('option').count()).toBe(12);
    expect(await page.getByRole('option', { name: '14', selected: true }).isVisible()).toBe(true);
    await page.getByRole('option', { name: '16' }).click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    expect(await log()).toEqual([]);
    await page.getByRole('combobox').click();
    await page.getByRole('option', { name: '16' }).click();
    await page.getByRole('listbox', { name: 'Minutes' }).getByRole('option', { name: '45' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    expect(await log()).toEqual(['16:45']);
    await page.close();
  });

  test('a time is typed and walked with the keys', async () => {
    const { page, log } = await stage.open('time');
    await press(page, 'Tab', 'ArrowDown');
    expect(await focused(page)).toBe('14');
    await press(page, '0', '9');
    expect(await focused(page)).toBe('09');
    await press(page, 'ArrowRight', 'ArrowUp', 'ArrowUp');
    expect(await focused(page)).toBe('20');
    await press(page, 'Home', 'ArrowUp');
    expect(await focused(page)).toBe('55');
    await press(page, 'Enter');
    expect(await log()).toEqual(['09:55']);
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    await settle(page);
    expect(await focused(page)).toBe('09:55');
    await page.close();
  });

  test('twelve hours, a step and limits', async () => {
    const { page, log } = await stage.open('twelve');
    const field = page.getByRole('combobox', { name: 'Alarm' });
    expect(await field.textContent()).toMatch(/^9:07\sAM$/);
    await field.click();
    const minutes = page.getByRole('listbox', { name: 'Minutes' });
    expect(await minutes.getByRole('option').allTextContents()).toEqual(['00', '07', '15', '30', '45']);
    expect(await page.getByRole('option', { name: '7', exact: true, disabled: true }).count()).toBe(1);
    await page.getByRole('option', { name: 'PM' }).click();
    expect(
      await page.getByRole('listbox', { name: 'Hours' }).getByRole('option', { selected: true }).textContent(),
    ).toBe('6');
    await page.getByRole('option', { name: '12', exact: true }).click();
    await page.getByRole('option', { name: '30', exact: true }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    expect(await log()).toEqual(['12:30']);
    await page.close();
  });

  test('an empty time starts inside the limits', async () => {
    const { page, log } = await stage.open('blank');
    await page.getByRole('combobox', { name: 'Start' }).click();
    await page.getByRole('button', { name: 'Done' }).click();
    expect((await log())[0]).toMatch(/^10:(00|05|10|15|20)$/);
    await page.close();
  });

  test('all words can be replaced', async () => {
    const { page } = await stage.open('words');
    expect(await page.getByRole('combobox', { name: 'Дата' }).textContent()).toBe('Ще не обрано');
    await page.getByRole('combobox').click();
    expect(await page.getByRole('dialog', { name: 'Оберіть дату' }).count()).toBe(1);
    expect(await page.getByRole('button', { name: 'Скасувати' }).count()).toBe(1);
    await page.close();
  });

  test('on a small phone the days are still 40 wide and nothing is cut', async () => {
    const { page } = await stage.open('date', { width: 320, height: 640 });
    await page.getByRole('combobox').click();
    const cell = (await page.getByRole('gridcell', { selected: true }).boundingBox())!;
    expect(cell.width).toBeGreaterThanOrEqual(40);
    const out = await page.evaluate(
      `[...document.querySelectorAll('[role=dialog] [role=gridcell], [role=dialog] [role=button]')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < 0 || b.right > innerWidth; }).length`,
    );
    expect(out).toBe(0);
    await page.close();
  });

  test.runIf(name === 'chromium')(
    'the fields are readable in every theme',
    async () => {
      const low = await inThemes(async (theme, mode) => {
        const spots: unknown[] = [];
        const { page } = await stage.open('form', { theme, mode, height: 1000 });
        for (const spot of await lowContrast(page)) spots.push([theme, mode, ...spot]);
        await page.close();
        return spots;
      });
      expect(low).toEqual([]);
    },
    90000,
  );
});
