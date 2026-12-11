import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { renderToString } from 'react-dom/server';
import { build } from 'vite';
import { BROWSERS, launch, styles } from '../../components/test/browser.helpers';
import { App } from './app';

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));
let script = '';
let html = '';

beforeAll(async () => {
  html = renderToString(<App />);
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    mode: 'development',
    define: { 'process.env.NODE_ENV': '"development"' },
    resolve: {
      alias: [
        { find: /^@tiles-kit\/core$/, replacement: path('../../core/src/index.ts') },
        { find: /^@tiles-kit\/core\/pure$/, replacement: path('../../core/src/pure.ts') },
        { find: /^@tiles-kit\/components$/, replacement: path('../../components/src/index.ts') },
      ],
    },
    build: {
      write: false,
      minify: false,
      target: 'es2022',
      lib: { entry: path('./client.tsx'), name: 'Client', formats: ['iife'], fileName: () => 'client.js' },
    },
  });
  script = ((Array.isArray(out) ? out[0] : out) as { output: { code: string }[] }).output[0]!.code;
}, 60000);

test('the server sends readable markup', () => {
  expect(html).toContain('data-tile="clock"');
  expect(html).toContain('Name this wall');
  expect(html).toMatch(/<label for="([^"]+)">Name<\/label><input[^>]*id="\1"/);
  expect(html).toMatch(/40 of 100/);
  expect(html).toContain('size content');
});

describe.each(BROWSERS)('react in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const open = async (): Promise<{ page: Page; problems: string[]; log: () => Promise<string[]> }> => {
    const page = await browser.newPage({ viewport: { width: 900, height: 900 }, reducedMotion: 'reduce' });
    const problems: string[] = [];
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()));
    page.on('pageerror', (e) => problems.push(String(e)));
    await page.setContent(
      `<!doctype html><html lang="en"><title>t</title><style>${styles()}</style><div id="app">${html}</div></html>`,
    );
    await page.addScriptTag({ content: script });
    await page.waitForSelector('[data-wall][data-ready]');
    return { page, problems, log: () => page.evaluate('window.log ?? []') };
  };
  const press = (page: Page, text: string) => page.getByRole('button', { name: text, exact: true }).click();

  test('hydrates twice-run effects without warnings and leaves nothing behind', async () => {
    const { page, problems } = await open();
    expect(problems).toEqual([]);
    expect(await page.locator('[data-part="marker"]').count()).toBe(2);
    expect(await page.locator('[data-tk="bars"] [data-part="plot"]').count()).toBe(1);
    await expect.poll(() => page.locator('[data-tk="notification"]').count()).toBe(1);
    await page.evaluate('unmount()');
    expect(await page.evaluate(`document.getElementById('app').innerHTML`)).toBe('');
    expect(await page.evaluate(`document.body.querySelectorAll('[data-tk],[aria-live]').length`)).toBe(0);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('the wall: React keeps the order, tiles come and go, opening is a prop', async () => {
    const { page, problems } = await open();
    const dom = () =>
      page.evaluate(`[...document.querySelectorAll('[data-wall]>[data-tile]')].map((e) => e.dataset.tile).join()`);
    await page.locator('[data-tile="clock"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => page.locator('#order').textContent()).toBe('mail,clock,map,notes');
    expect(await dom()).toBe('mail,clock,map,notes');
    expect(await page.evaluate('document.activeElement.dataset.tile')).toBe('clock');
    await press(page, 'swap tiles');
    expect(await dom()).toBe('extra,clock,map,notes');
    const top = () =>
      page.evaluate(
        `(() => { const a = document.querySelector('[data-tile=extra]').getBoundingClientRect(), b = document.querySelector('[data-tile=clock]').getBoundingClientRect(); return Math.round(b.left - a.right); })()`,
      );
    await expect.poll(top).toBe(12);
    await press(page, 'gap');
    await expect.poll(top).toBe(30);
    await press(page, 'open map');
    await expect.poll(() => page.locator('#opened').textContent()).toBe('map');
    await page.evaluate('document.activeElement.blur()');
    await page.keyboard.press('Escape');
    await expect.poll(() => page.locator('#opened').textContent()).toBe('null');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('fields: errors from the server, controlled slider and textarea', async () => {
    const { page, problems, log } = await open();
    const input = page.getByLabel('Name', { exact: true });
    const error = page.locator('#form [data-part="error"]').first();
    await press(page, 'Send');
    expect(await input.getAttribute('aria-invalid')).toBe('true');
    expect(await error.textContent()).not.toBe('');
    await input.fill('taken');
    expect(await error.textContent()).toBe('');
    for (let i = 0; i < 2; i++) {
      await press(page, 'Send');
      await expect.poll(() => error.textContent()).toBe('This name is taken');
      expect(await page.getByText('Pick again').isVisible()).toBe(true);
      await input.fill('other');
      expect(await error.textContent()).toBe('');
      await input.fill('taken');
    }
    await input.fill('free');
    await press(page, 'Send');
    expect(await log()).toEqual(['submit taken', 'submit taken', 'submit free']);
    expect(await page.getByText('Pick again').count()).toBe(0);

    const slider = page.getByRole('slider');
    await slider.focus();
    await page.keyboard.press('End');
    expect(await slider.inputValue()).toBe('80');
    expect(await slider.getAttribute('aria-valuetext')).toBe('80 of 100');
    expect(await page.locator('output[data-part="value"]').textContent()).toBe('80 of 100');
    await press(page, 'fill');
    expect(await page.locator('output[data-part="value"]').textContent()).toBe('10 of 100');
    expect(await slider.evaluate((e) => (e as HTMLElement).style.getPropertyValue('--_v'))).toBe('0.1');
    expect(await page.locator('[data-part="count"]').textContent()).toBe('1 character left');
    await page.getByLabel('Note', { exact: true }).fill('much too long');
    expect(await page.locator('[data-part="count"]').textContent()).toBe('3 characters too many');

    const password = page.getByLabel('Password');
    await press(page, 'Show');
    expect(await password.getAttribute('type')).toBe('text');
    expect(await page.getByLabel('All rooms').evaluate((e) => (e as HTMLInputElement).indeterminate)).toBe(true);
    await page.getByText('Snap').click();
    expect(await page.getByRole('switch').isChecked()).toBe(true);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('the dialog follows the prop, gives its answer and the focus back', async () => {
    const { page, problems, log } = await open();
    const box = page.locator('dialog');
    await press(page, 'Rename');
    expect(await box.evaluate((e) => (e as HTMLDialogElement).open)).toBe(true);
    await press(page, 'Save');
    expect(await box.evaluate((e) => (e as HTMLDialogElement).open)).toBe(true);
    await page.getByLabel('Wall name').fill('bad');
    await press(page, 'Save');
    expect(await box.evaluate((e) => (e as HTMLDialogElement).open)).toBe(true);
    await page.getByLabel('Wall name').fill('Hall');
    await page.keyboard.press('Enter');
    await expect.poll(log).toEqual(['close save']);
    expect(await page.evaluate('document.activeElement.textContent')).toBe('Rename');
    await press(page, 'Rename');
    await press(page, 'Cancel');
    await expect.poll(log).toEqual(['close save', 'close cancel']);
    await press(page, 'Rename');
    await page.keyboard.press('Escape');
    await expect.poll(log).toEqual(['close save', 'close cancel', 'close none']);
    await press(page, 'Rename');
    await press(page, 'From code');
    await expect.poll(() => box.evaluate((e) => (e as HTMLDialogElement).open)).toBe(false);
    await press(page, 'Rename');
    await press(page, 'Unmount');
    expect(await box.count()).toBe(0);
    expect(await log()).toHaveLength(3);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('tabs: the parent can refuse a change, tabs can be replaced', async () => {
    const { page, problems, log } = await open();
    const chosen = (i: number) =>
      page.locator('[data-tk="tabs"]').nth(i).locator('[aria-selected="true"]').textContent();
    expect([await chosen(0), await chosen(1)]).toEqual(['size', 'free color']);
    await page.getByRole('tab', { name: 'color', exact: true }).click();
    await expect.poll(() => chosen(0)).toBe('color');
    expect(await page.getByText('color content', { exact: true }).isVisible()).toBe(true);
    await page.getByRole('tab', { name: 'share', exact: true }).click();
    expect(await chosen(0)).toBe('color');
    expect(await log()).toEqual(['tab color', 'tab share']);
    await press(page, 'other tabs');
    expect([await chosen(0), await chosen(1)]).toEqual(['color', 'free color']);
    expect(await page.getByRole('tab').count()).toBe(4);
    await page.getByRole('tab', { name: 'free more' }).click();
    expect(await page.getByText('more free content').isVisible()).toBe(true);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('tooltip, notifications, progress, chart and list', async () => {
    const { page, problems, log } = await open();
    await page.getByRole('button', { name: 'Share it' }).hover();
    await expect.poll(() => page.getByRole('tooltip').isVisible()).toBe(true);
    expect(await page.getByRole('tooltip').textContent()).toBe('Copies a link');
    await press(page, 'more');
    expect(await page.getByRole('progressbar', { name: 'Upload' }).getAttribute('value')).toBe('75');
    expect(await page.locator('[data-tk="measure"] [data-part="value"]').textContent()).toBe('75%');
    expect(await page.locator('[data-tk="ring"]').getAttribute('aria-valuenow')).toBe('75');
    await press(page, 'wait');
    expect(await page.locator('[data-tk="measure"] [data-part="value"]').textContent()).toBe('Waiting');
    expect(await page.locator('[data-tk="ring"]').getAttribute('aria-valuenow')).toBe(null);
    await press(page, 'new data');
    expect(await page.locator('[data-tk="bars"] [data-part="bar"]').count()).toBe(3);
    await page.locator('[data-tk="bars"] [data-part="hit"]').nth(2).click();
    await press(page, 'Hall 5 min');
    expect(await page.locator('#none + [data-part="empty"]').isVisible()).toBe(true);
    await page.locator('#notify').click();
    await expect.poll(() => page.getByText('<b>not html</b>').isVisible()).toBe(true);
    await press(page, 'Undo');
    expect(await log()).toEqual(['bar Wed', 'hall', 'undo']);
    expect(problems).toEqual([]);
    await page.close();
  });
});
