import { afterAll, beforeAll, describe, expect, expectTypeOf, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import type {
  BadgeProps,
  CardLinkProps,
  ChipPlainProps,
  ChipRemoveProps,
  DividerProps,
  NoticeProps,
} from '../src/index';
import { DisplayScene } from './display.scenes';
import { bundle, load, press, render } from './harness';

let script = '';
beforeAll(async () => {
  script = await bundle('./display.client.tsx');
}, 60000);

test('types refuse what the markup cannot do', () => {
  expectTypeOf<{ children: string; onClick: () => void }>().not.toExtend<ChipPlainProps>();
  expectTypeOf<{ children: string; onRemove: () => void }>().not.toExtend<ChipRemoveProps>();
  expectTypeOf<{ href: string; actions: string }>().not.toExtend<CardLinkProps>();
  expectTypeOf<{ label: string; vertical: true }>().not.toExtend<DividerProps>();
  expectTypeOf<{ kind: 'success' }>().not.toExtend<BadgeProps>();
  expectTypeOf<{ kind: 'done'; children: string }>().toExtend<NoticeProps>();
});

describe.each(BROWSERS)('display components in React in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const open = () => load(browser, script, render(<DisplayScene />));

  test('names, roles and heading levels', async () => {
    const { page, problems } = await open();
    const count = (role: Parameters<typeof page.getByRole>[0], options: object) =>
      page.getByRole(role, options).count();
    expect(await count('heading', { level: 1, name: 'Jobs' })).toBe(1);
    expect(await count('heading', { level: 2, name: 'Saved' })).toBe(1);
    expect(await count('heading', { level: 3, name: 'No jobs yet' })).toBe(1);
    expect(await count('heading', { level: 4, name: 'Kitchen' })).toBe(1);
    expect(await page.getByRole('heading').count()).toBe(4);
    expect(await count('img', { name: 'Healthy' })).toBe(1);
    expect(await count('img', { name: 'Ann Mary Lee' })).toBe(1);
    expect(await count('separator', {})).toBe(1);
    expect(await count('alert', {})).toBe(1);
    expect(await page.locator('#page').getAttribute('data-scale')).toBe('l');
    expect(await page.locator('#icon').getAttribute('aria-hidden')).toBe('true');
    expect(await page.locator('#ann').textContent()).toBe('AL');
    expect(await page.locator('#eva').textContent()).toBe('Є');
    expect(await page.locator('#stat [data-part="delta"]').textContent()).toBe('Down 12%');
    expect(await page.locator('#same [data-part="delta"]').textContent()).toBe('same');
    expect(await page.locator('#notice [data-part="title"]').textContent()).toBe('Error: Could not load');
    expect(await page.locator('#done').textContent()).toBe('Готово: Saved');
    expect(await page.locator('#done').getAttribute('role')).toBe('status');
    expect(
      await page
        .locator('[data-tk="loading"]')
        .evaluateAll((all) =>
          all.map((el) => [
            el.getAttribute('role'),
            el.getAttribute('aria-busy'),
            el.firstElementChild!.textContent,
            el.querySelectorAll('[data-tk="skeleton"][aria-hidden="true"]').length,
          ]),
        ),
    ).toEqual([
      ['status', 'true', 'Loading jobs', 3],
      ['status', 'true', 'Loading people', 1],
    ]);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('refs, classes and marks reach the element', async () => {
    const { page, problems } = await open();
    expect(await page.evaluate('refs()')).toEqual(['badge', 'button']);
    expect(await page.locator('#active').getAttribute('class')).toBe('mine');
    expect(await page.locator('#active [data-part="mark"]').count()).toBe(1);
    expect(await page.locator('#count [data-part="mark"]').count()).toBe(0);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a broken image leaves the initials, a good one stays', async () => {
    const { page, problems } = await open();
    await expect.poll(() => page.locator('#broken img').count()).toBe(0);
    expect(await page.locator('#broken').textContent()).toBe('B');
    expect(await page.locator('#good img').count()).toBe(1);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('chips toggle and leave with the keyboard, a disabled one does nothing', async () => {
    const { page, problems, log } = await open();
    const remote = page.getByRole('button', { name: 'Remote' });
    await remote.focus();
    await page.keyboard.press('Space');
    expect(await remote.getAttribute('aria-pressed')).toBe('true');
    await page.getByRole('button', { name: 'Office' }).click({ force: true });
    await page.getByRole('button', { name: 'Remove React' }).focus();
    await page.keyboard.press('Enter');
    expect(await page.getByRole('button', { name: /^Remove/ }).count()).toBe(1);
    expect(await page.locator('#still').evaluate((el) => el.localName)).toBe('span');
    expect(await log()).toEqual([]);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a card is a button, a link of the router or a plain box', async () => {
    const { page, problems } = await open();
    const pick = page.getByRole('button', { name: 'Pick me' });
    await pick.click();
    expect(await pick.getAttribute('aria-pressed')).toBe('true');
    expect(await pick.locator('div, p, h1, h2, h3, h4').count()).toBe(0);
    const job = page.getByRole('link', { name: 'Job' });
    expect(await job.evaluate((el) => [el.hasAttribute('data-router'), el.getAttribute('aria-current')])).toEqual([
      true,
      'page',
    ]);
    expect(await page.locator('#plain').evaluate((el) => el.localName)).toBe('div');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a notice changes its kind and runs its action', async () => {
    const { page, problems, log } = await open();
    await press(page, 'Retry');
    expect(await log()).toEqual(['retry']);
    await page.evaluate(`setKind('warning')`);
    const notice = page.locator('#notice');
    expect([await notice.getAttribute('role'), await notice.getAttribute('data-kind')]).toEqual(['status', 'warning']);
    expect(await notice.locator('[data-part="title"]').textContent()).toBe('Warning: Could not load');
    expect(problems).toEqual([]);
    await page.close();
  });
});
