import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { bundle, load, press } from './harness';

let script = '';
beforeAll(async () => {
  script = await bundle('./display.client.ts');
}, 60000);

describe.each(BROWSERS)('display components in Angular in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const open = (story = 'display') => load(browser, script, { story });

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

  test('classes and marks reach the element, an empty part is not drawn', async () => {
    const { page, problems } = await open();
    expect(await page.locator('#active').getAttribute('class')).toBe('mine');
    expect(await page.locator('#active [data-part="mark"]').count()).toBe(1);
    expect(await page.locator('#count [data-part="mark"]').count()).toBe(0);
    expect(await page.locator('#score [data-part="mark"]').count()).toBe(0);
    const marks = (id: string) => page.locator(id).evaluate((el) => [el.dataset['kind'], el.dataset['tone']]);
    expect([await marks('#score'), await marks('#news')]).toEqual([
      ['done', undefined],
      ['info', 'a'],
    ]);
    const parts = (id: string) =>
      page
        .locator(id)
        .evaluate((el) => [...el.querySelectorAll('[data-part]')].map((one) => one.getAttribute('data-part')));
    expect(await parts('#bare')).toEqual(['text', 'actions']);
    expect(await parts('#short')).toEqual(['mark', 'content', 'title', 'word']);
    expect(await parts('#nothing')).toEqual(['title']);
    expect(await parts('#plain')).toEqual(['text', 'title', 'note', 'actions', 'body', 'footer']);
    expect(await page.locator('#plain').getAttribute('title')).toBe(null);
    expect(await page.locator('#spent [data-part="delta"]').getAttribute('data-kind')).toBe('error');
    expect(await page.locator('#stat [data-part="delta"]').getAttribute('data-kind')).toBe(null);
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
    await expect.poll(() => remote.getAttribute('aria-pressed')).toBe('true');
    await page.getByRole('button', { name: 'Office' }).click({ force: true });
    await page.getByRole('button', { name: 'Remove Angular' }).focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.getByRole('button', { name: /^Remove/ }).count()).toBe(1);
    expect(await page.locator('#still').evaluate((el) => el.localName)).toBe('span');
    expect(await log()).toEqual([]);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a card is a button, a link of the router or a plain box', async () => {
    const { page, problems } = await open();
    const pick = page.getByRole('button', { name: 'Pick me' });
    await pick.click();
    await expect.poll(() => pick.getAttribute('aria-pressed')).toBe('true');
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
    await page.evaluate(`set({ kind: 'warning' })`);
    const notice = page.locator('#notice');
    expect([await notice.getAttribute('role'), await notice.getAttribute('data-kind')]).toEqual(['status', 'warning']);
    expect(await notice.locator('[data-part="title"]').textContent()).toBe('Warning: Could not load');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('tabs: the parent can refuse a change, tabs can be replaced', async () => {
    const { page, problems, log } = await open('data');
    const chosen = (id: string) => page.locator(`#${id} [aria-selected="true"]`).textContent();
    const both = async () => [await chosen('held'), await chosen('free')];
    expect(await both()).toEqual(['size', 'free color']);
    await page.getByRole('tab', { name: 'color', exact: true }).click();
    await expect.poll(() => chosen('held')).toBe('color');
    expect(await page.getByText('color content', { exact: true }).isVisible()).toBe(true);
    await page.getByRole('tab', { name: 'share', exact: true }).click();
    await expect.poll(log).toEqual(['tab color', 'tab share']);
    expect(await chosen('held')).toBe('color');
    await page.evaluate(`set({ ids: ['color', 'more'] })`);
    expect(await both()).toEqual(['color', 'free color']);
    await page.getByRole('tab', { name: 'free more' }).click();
    expect(await page.getByText('more free content').isVisible()).toBe(true);
    await page.evaluate('set({ manual: true })');
    await page.getByRole('tab', { name: 'color', exact: true }).focus();
    await page.keyboard.press('ArrowRight');
    expect(await log()).toHaveLength(2);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('progress and ring follow their value, language and format', async () => {
    const { page, problems } = await open('data');
    const text = page.locator('[data-tk="measure"] [data-part="value"]');
    const read = async () => (await text.textContent())!.replace(/\s/, ' ');
    const bar = page.getByRole('progressbar', { name: 'Done' });
    expect([await read(), await bar.getAttribute('value'), await bar.getAttribute('id')]).toEqual([
      '50,0 %',
      '0.5',
      'done',
    ]);
    expect(await page.locator('[id="done"]').count()).toBe(1);
    await page.evaluate('set({ locale: undefined })');
    expect(await read()).toBe('50.0%');
    await page.evaluate('set({ value: null })');
    expect([await read(), await bar.getAttribute('value')]).toEqual(['Waiting', null]);
    await page.evaluate('set({ waiting: undefined })');
    expect(await read()).toBe('');
    await page.evaluate(`set({ value: 0.25, locale: 'de' })`);
    expect(await read()).toBe('25,0 %');
    const ring = page.getByRole('progressbar', { name: 'Ring' });
    expect(await ring.evaluate((el) => [el.textContent, el.getAttribute('aria-valuenow'), el.dataset['kind']])).toEqual(
      ['3 of 4', '3', 'done'],
    );
    expect(problems).toEqual([]);
    await page.close();
  });

  test('charts select, change their options and leave', async () => {
    const { page, problems, log } = await open('data');
    const bars = page.locator('[data-tk="bars"]').first();
    await bars.locator('[data-part="hit"]').nth(1).click();
    await expect.poll(log).toEqual(['day tu']);
    expect(await page.locator('#quiet [data-part="hit"]').count()).toBe(0);
    expect(await bars.locator('[data-part="plot"]').count()).toBe(1);
    await page.evaluate(`set({ look: 'rows', days: 3 })`);
    expect([await bars.getAttribute('data-look'), await bars.locator('[data-part="bar"]').count()]).toEqual([
      'rows',
      3,
    ]);
    await page.evaluate('set({ look: undefined })');
    expect(await bars.getAttribute('data-look')).toBe(null);

    const chart = page.locator('#spending');
    expect(await chart.locator('[data-part="plot"]').count()).toBe(1);
    expect(await chart.locator('[data-part="center"]').innerText()).toMatch(/^1,000\s+in May$/);
    await page.getByRole('button', { name: 'Food: 300 USD, 30%' }).click();
    await expect
      .poll(() => chart.locator('[aria-pressed="true"]').getAttribute('aria-label'))
      .toBe('Food: 300 USD, 30%');
    expect(await log()).toEqual(['day tu', 'f1']);
    await page.evaluate('set({ pie: true, short: true })');
    expect(await chart.getAttribute('data-look')).toBe('pie');
    expect([
      await chart.locator('[data-part="arc"]').count(),
      await chart.locator('[data-part="center"]').count(),
    ]).toEqual([2, 0]);
    await page.evaluate('set({ pie: false, legend: false })');
    expect(await chart.evaluate((el) => [el.className, el.dataset['look'], el.dataset['legend']])).toEqual([
      'mine',
      undefined,
      'off',
    ]);
    await page.evaluate('set({ shown: false })');
    expect(await chart.count()).toBe(0);
    expect(await page.getByText('No spending').count()).toBe(1);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('list rows, links and the words of an empty list', async () => {
    const { page, problems, log } = await open('data');
    const read = (name: string, names: string[]) =>
      page.getByRole('link', { name }).evaluate((el, all) => all.map((one) => el.getAttribute(one)), names);
    expect(await read('Kitchen', ['data-part', 'class', 'aria-current', 'type'])).toEqual([
      'row',
      'mine',
      'page',
      null,
    ]);
    expect(await read('linked', ['data-tk', 'data-look', 'type'])).toEqual(['button', 'hot', null]);
    await press(page, 'Hall 5 min');
    await expect.poll(log).toEqual(['hall']);
    expect(await page.locator('#off').isDisabled()).toBe(true);
    expect(await page.locator('#plain').getAttribute('data-part')).toBe('row');
    const task = page.getByLabel(/Buy grout/);
    await task.click();
    expect(await task.isChecked()).toBe(false);
    const empty = page.locator('#none + [data-part="empty"]');
    expect(await empty.isVisible()).toBe(true);
    await page.evaluate(`set({ empty: 'Changed' })`);
    expect(await empty.textContent()).toBe('Changed');
    await page.evaluate('set({ empty: undefined })');
    expect(await empty.count()).toBe(0);
    await page.evaluate('unmount()');
    expect(await page.evaluate(`document.getElementById('app').innerHTML`)).toBe('');
    expect(problems).toEqual([]);
    await page.close();
  });
});
