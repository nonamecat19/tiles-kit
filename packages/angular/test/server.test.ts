import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { ACTS, KEYS, START, shown } from './forms.acts';
import { SERVER, bundle, compiled, hydrate, press, serve } from './harness';

const FILES = ['controls', 'display', 'forms', 'mirror', 'overlays', 'wall'];
const SKIPPED = ['doubled'];
const BROKEN = '<img alt="" src="data:image/png;base64,AAAA">';

let server: Awaited<ReturnType<typeof serve>>;
const scripts = new Map<string, string>();
beforeAll(async () => {
  const entries = FILES.map((file) => [file, `./${file}.client.ts`] as const);
  const plugin = compiled(SERVER, ...entries.map(([, entry]) => entry));
  server = await serve(plugin);
  for (const [file, entry] of entries) scripts.set(file, await bundle(entry, plugin));
}, 120000);

const RESTED = `new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done))))`;

test('every scene renders without the DOM in the global scope and without an error', async () => {
  expect([typeof globalThis.window, typeof globalThis.document]).toEqual(['undefined', 'undefined']);
  expect(server.stories.length).toBeGreaterThan(20);
  expect([...new Set(server.stories.map(([file]) => file))]).toEqual(FILES);
  for (const [file, story] of server.stories) {
    const { html, problems } = await server.render(file, story);
    expect(problems, `${file} ${story}`).toEqual([]);
    expect(html).toContain('ng-server-context');
  }
});

test('the server marks the chosen option and writes the values of a form', async () => {
  for (const story of ['reactive', 'model']) {
    const { html } = await server.render('forms', story);
    expect(html).toMatch(/<option value="kitchen" selected="">/);
    expect(html).not.toMatch(/<option value="hall" selected/);
    expect(html).toMatch(/<textarea[^>]*>hello<\/textarea>/);
    const values = [...html.matchAll(/<input[^>]*type="(?:range|number)"[^>]*value="(\d+)"/g)].map(
      ([, value]) => value,
    );
    expect(values).toEqual(['30', '2', '3', '20', '80']);
    expect(html).toMatch(/<input type="radio"[^>]*value="3"[^>]*checked=""/);
    expect(html).toMatch(/<input[^>]*value="Angular"/);
  }
});

describe.each(BROWSERS)('hydration in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const open = async (file: string, story: string) => {
    const { html } = await server.render(file, story);
    return hydrate(browser, scripts.get(file)!, html);
  };

  test('every scene keeps the nodes of the server and says nothing', async () => {
    for (const [file, story] of server.stories) {
      if (SKIPPED.includes(story)) continue;
      const { page, problems, kept } = await open(file, story);
      await page.evaluate(RESTED);
      const usual = { lost: [], skipped: 0, isHydrated: true };
      const wanted = story === 'display' ? { ...usual, lost: [BROKEN], skipped: 1 } : usual;
      expect(kept, `${file} ${story}`).toEqual(wanted);
      expect(problems, `${file} ${story}`).toEqual([]);
      await page.evaluate('unmount()');
      expect(await page.locator('#app > *').count(), story).toBe(0);
      await page.close();
    }
  }, 120000);

  test.each(['reactive', 'model'])('the controls of a %s form work', async (story) => {
    const { page, problems } = await open('forms', story);
    await expect.poll(() => shown(page)).toEqual(START);
    for (const key of KEYS) await ACTS[key]![0](page);
    await expect.poll(() => shown(page)).toEqual(Object.fromEntries(KEYS.map((key) => [key, ACTS[key]![1]])));
    expect(problems).toEqual([]);
    await page.close();
  });

  test('the wall moves and opens its tiles', async () => {
    const { page, problems } = await open('wall', 'twoWay');
    await page.waitForSelector('[data-wall][data-ready]');
    await page.locator('[data-tile="a"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => page.locator('#order').textContent()).toBe('b,a,c');
    await press(page, 'open b');
    await expect.poll(() => page.locator('#opened').textContent()).toBe('b');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('the overlays open and answer', async () => {
    const { page, problems, log } = await open('overlays', 'overlays');
    await press(page, 'More');
    await page.getByRole('menuitemcheckbox', { name: 'Grid' }).click();
    await expect.poll(log).toContain('grid true');
    await press(page, 'Filter');
    await expect.poll(() => page.getByRole('button', { name: 'Done' }).isVisible()).toBe(true);
    await press(page, 'Done');
    await expect.poll(() => page.locator('[data-tk="popover"]').isVisible()).toBe(false);
    await press(page, 'Sheet');
    await expect.poll(() => page.getByRole('dialog', { name: 'Room' }).isVisible()).toBe(true);
    await press(page, 'Close');
    await expect.poll(() => page.getByRole('dialog', { name: 'Room' }).isVisible()).toBe(false);
    await page.locator('summary', { hasText: 'Second' }).click();
    await expect.poll(log).toContain('second true');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('tabs and charts can be used', async () => {
    const { page, problems, log } = await open('display', 'data');
    await page.getByRole('tab', { name: 'color', exact: true }).click();
    await expect.poll(log).toContain('tab color');
    await expect.poll(() => page.getByText('color content', { exact: true }).isVisible()).toBe(true);
    await page.locator('#spending').getByRole('button', { name: /Food/ }).click();
    await expect.poll(log).toContain('f1');
    expect(await page.locator('[data-tk="bars"][data-live]').count()).toBe(2);
    expect(problems).toEqual([]);
    await page.close();
  });
});
