import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { bundle, load, press, render } from './harness';
import { Overlays } from './overlays.scenes';

const TEN_FRAMES = '(async () => { for (let i = 0; i < 10; i++) await new Promise(requestAnimationFrame); })()';

let script = '';
beforeAll(async () => {
  script = await bundle('./overlays.client.ts');
}, 60000);

test('the server prints closed overlays with their roles', async () => {
  const { body } = await render(Overlays);
  expect(body).toMatch(/<div(?=[^>]*role="menu")[^>]*popover="auto"/);
  expect(body).toMatch(/<details open[^>]*data-tk="disclosure"/);
  expect(body).toContain('role="alertdialog"');
  expect(body).not.toContain('data-live');
});

describe.each(BROWSERS)('overlays in Vue in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const open = async () => {
    const opened = await load(browser, script, await render(Overlays));
    await opened.page.waitForFunction(`document.querySelectorAll('[popover][data-live]').length === 3`);
    return opened;
  };
  const focused = (page: Page) => page.evaluate('document.activeElement.textContent');

  test('the state of a menu item belongs to the app', async () => {
    const { page, problems, log } = await open();
    const grid = page.getByRole('menuitemcheckbox', { name: 'Grid' });
    await press(page, 'More');
    await page.getByRole('menu', { name: 'More' }).waitFor();
    await grid.focus();
    await page.keyboard.press('Space');
    expect(await grid.getAttribute('aria-checked')).toBe('true');
    await page.evaluate('set({ refuse: true })');
    await grid.click();
    expect(await page.locator('[role=menuitemcheckbox]').getAttribute('aria-checked')).toBe('true');
    await press(page, 'More');
    await page.getByRole('menuitemradio', { name: 'By date' }).click();
    expect(await page.locator('[role=menuitemradio]').last().getAttribute('aria-checked')).toBe('true');
    await press(page, 'More');
    await page.getByText('Copy').click({ force: true });
    await page.getByRole('menuitem', { name: 'Help' }).click();
    expect(await page.evaluate('location.hash')).toBe('#help');
    await page.waitForFunction(`window.log?.filter((one) => one === 'menu false').length === 3`);
    expect((await log()).filter((one) => !one.startsWith('menu'))).toEqual(['grid true', 'grid false']);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a menu keeps working after the button and the items change', async () => {
    const { page, problems } = await open();
    await page.evaluate('set({ round: 1, extra: true })');
    await press(page, 'More');
    await page.keyboard.press('e');
    expect(await focused(page)).toBe('Extra');
    await page.keyboard.press('Escape');
    expect(await focused(page)).toBe('More');
    await page.evaluate('menu.value.open({ clientX: 50, clientY: 60 })');
    expect(await page.evaluate('menu.value.isOpen')).toBe(true);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('menu', { name: 'Settings' }).waitFor();
    expect(await focused(page)).toBe('Size');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a popover follows open', async () => {
    const { page, problems, log } = await open();
    const isOpen = () => page.evaluate('popover.value.isOpen');
    await press(page, 'Filter');
    await page.waitForFunction(`window.log?.includes('filter true')`);
    await press(page, 'Done');
    await page.waitForFunction('!popover.value.isOpen');
    expect(await focused(page)).toBe('Filter');
    await page.evaluate('showFilter(true)');
    expect(await isOpen()).toBe(true);
    await page.keyboard.press('Escape');
    await page.waitForFunction(`window.log?.includes('filter false')`);
    await page.evaluate('set({ refuse: true })');
    await press(page, 'Filter');
    await page.waitForFunction('!popover.value.isOpen');
    await page.evaluate(TEN_FRAMES);
    expect(await isOpen()).toBe(false);
    expect(await log()).toEqual(['filter true', 'filter false', 'filter true']);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a confirmation starts on Cancel and stays while it is busy', async () => {
    const { page, problems, log } = await open();
    const box = page.getByRole('alertdialog', { name: 'Delete the wall?' });
    const ask = async () => {
      await press(page, 'More');
      await page.getByRole('menuitem', { name: 'Delete' }).click();
      await box.waitFor();
    };
    const answers = async () => (await log()).filter((one) => /^(cancel|confirm)$/.test(one));
    await ask();
    expect(await focused(page)).toBe('Cancel');
    expect(await box.getAttribute('aria-describedby')).toBeTruthy();
    await page.keyboard.press('Escape');
    await box.waitFor({ state: 'hidden' });
    await page.waitForFunction(`window.log?.includes('cancel')`);
    expect([await answers(), await focused(page)]).toEqual([['cancel'], 'More']);
    await ask();
    await page.evaluate('set({ busy: true })');
    expect(await focused(page)).toBe('Cancel');
    await page.keyboard.press('Enter');
    for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
    expect(await page.getByRole('button', { name: 'Delete now' }).getAttribute('data-kind')).toBe('error');
    await page.getByRole('button', { name: 'Delete now' }).click({ force: true });
    await page.evaluate(TEN_FRAMES);
    expect([await answers(), await box.isVisible()]).toEqual([['cancel'], true]);
    await page.evaluate('set({ busy: false })');
    await press(page, 'Delete now');
    await box.waitFor({ state: 'hidden' });
    expect(await answers()).toEqual(['cancel', 'confirm']);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a sheet has a close button, disclosures follow open', async () => {
    const { page, problems, log } = await open();
    await press(page, 'Sheet');
    const sheet = page.getByRole('dialog', { name: 'Room' });
    const box = (await sheet.boundingBox())!;
    expect([box.x + box.width, box.y, box.height]).toEqual([892, 8, 884]);
    await press(page, 'Close');
    await sheet.waitFor({ state: 'hidden' });
    const [first, second] = [page.getByText('first text'), page.getByText('second text')];
    expect([await first.isVisible(), await second.isVisible()]).toEqual([true, false]);
    await page.getByText('First', { exact: true }).click();
    await first.waitFor({ state: 'hidden' });
    await page.getByText('Second', { exact: true }).click();
    await page.waitForFunction(`window.log?.includes('second true')`);
    await second.waitFor();
    await page.evaluate('set({ refuse: true })');
    await page.getByText('Second', { exact: true }).click();
    await page.waitForFunction(`window.log?.includes('second false')`);
    await second.waitFor();
    expect(await log()).toEqual(['first false', 'second true', 'second false']);
    expect(problems).toEqual([]);
    await page.evaluate('unmount()');
    await page.close();
  });
});
