import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { bundle, frames, load, press } from './harness';

let script = '';
beforeAll(async () => {
  script = await bundle('./overlays.client.ts');
}, 60000);

describe.each(BROWSERS)('overlays in Angular in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const open = async () => {
    const opened = await load(browser, script, { story: 'overlays' });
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
    await expect.poll(() => grid.getAttribute('aria-checked')).toBe('true');
    await page.evaluate('set({ refuse: true })');
    await grid.click();
    expect(await page.locator('[role=menuitemcheckbox]').first().getAttribute('aria-checked')).toBe('true');
    await press(page, 'More');
    await page.getByRole('menuitemradio', { name: 'By date' }).click();
    await expect.poll(() => page.locator('[role=menuitemradio]').last().getAttribute('aria-checked')).toBe('true');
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
    await page.evaluate('menu.current.open({ clientX: 50, clientY: 60 })');
    expect(await page.evaluate('menu.current.isOpen')).toBe(true);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('menu', { name: 'Settings' }).waitFor();
    expect(await focused(page)).toBe('Size');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a popover follows open', async () => {
    const { page, problems, log } = await open();
    const isOpen = () => page.evaluate('popover.current.isOpen');
    await press(page, 'Filter');
    await page.waitForFunction(`window.log?.includes('filter true')`);
    await press(page, 'Done');
    await page.waitForFunction('!popover.current.isOpen');
    expect(await focused(page)).toBe('Filter');
    await page.evaluate('set({ filter: true })');
    expect(await isOpen()).toBe(true);
    await page.keyboard.press('Escape');
    await page.waitForFunction(`window.log?.includes('filter false')`);
    await page.evaluate('set({ refuse: true })');
    await press(page, 'Filter');
    await page.waitForFunction('!popover.current.isOpen');
    await frames(page);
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
    await frames(page);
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

  test('a prevented click keeps the item and the marks of a menu stay on it', async () => {
    const { page, problems, log } = await open();
    await press(page, 'More');
    await page.getByRole('menuitemcheckbox', { name: 'Held' }).click();
    await page.waitForFunction(`window.log?.includes('menu false')`);
    expect(await log()).not.toContain('held');
    const menu = page.locator('[data-tk="menu"]').first();
    expect(await menu.getAttribute('class')).toBe('mine');
    expect(await menu.locator('[data-part="item"]').first().getAttribute('data-danger')).toBe('');
    expect(await menu.locator('[data-part="item"]').nth(1).getAttribute('disabled')).toBe(null);
    const bare = page.locator('#bare');
    expect([await bare.getAttribute('aria-describedby'), await bare.locator('[data-part="text"]').count()]).toEqual([
      null,
      0,
    ]);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a dialog follows open, gives its answer and the focus back', async () => {
    const { page, problems, log } = await load(browser, script, { story: 'dialogs' });
    const box = page.locator('dialog');
    const isOpen = () => box.evaluate((el) => (el as HTMLDialogElement).open);
    await press(page, 'Rename');
    await expect.poll(isOpen).toBe(true);
    expect(await page.getByRole('dialog', { name: 'Name this wall' }).count()).toBe(1);
    expect(await box.getAttribute('title')).toBe(null);
    await press(page, 'Save');
    expect(await isOpen()).toBe(true);
    await page.getByLabel('Wall name').fill('bad');
    await press(page, 'Save');
    await press(page, 'Held');
    expect([await isOpen(), await log()]).toEqual([true, []]);
    await page.getByLabel('Wall name').fill('Hall');
    await page.keyboard.press('Enter');
    await expect.poll(log).toEqual(['close save']);
    expect(await focused(page)).toBe('Rename');
    await press(page, 'Rename');
    await press(page, 'Cancel');
    await expect.poll(log).toEqual(['close save', 'close cancel']);
    await press(page, 'Rename');
    await expect.poll(isOpen).toBe(true);
    await page.evaluate('set({ keep: true })');
    await page.keyboard.press('Escape');
    await expect.poll(log).toEqual(['close save', 'close cancel', 'close none']);
    await expect.poll(isOpen).toBe(true);
    await page.evaluate('set({ dismiss: true, keep: false })');
    await page.mouse.click(5, 5);
    await expect.poll(isOpen).toBe(false);
    await press(page, 'Rename');
    await press(page, 'From code');
    await expect.poll(isOpen).toBe(false);
    await press(page, 'Rename');
    await press(page, 'Unmount');
    await expect.poll(() => box.count()).toBe(0);
    expect(await log()).toHaveLength(4);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('notifications follow their options and leave with the element', async () => {
    const { page, problems, log } = await load(browser, script, { story: 'notes' });
    const note = page.locator('[data-tk="notification"]', { hasText: 'Saved' });
    await press(page, 'notify');
    expect([await note.count(), await note.getAttribute('data-tone')]).toEqual([1, 'a']);
    await page.evaluate(`set({ tone: 'b', label: 'Changed' })`);
    await press(page, 'notify');
    expect(await note.last().getAttribute('data-tone')).toBe('b');
    expect(await page.locator('[data-tk="notifications"][aria-label="Changed"]').count()).toBe(1);
    await page.evaluate(`set({ place: 'top' })`);
    expect([await note.count(), await log()]).toEqual([0, ['note destroy', 'note destroy']]);
    await press(page, 'notify');
    await press(page, 'other');
    expect(await page.locator('[data-tk="notifications"]').count()).toBe(2);
    await page.evaluate('set({ shown: false })');
    expect(await page.locator('[data-tk="notifications"]').count()).toBe(1);
    await page.evaluate('unmount()');
    expect(await page.locator('[data-tk="notifications"]').count()).toBe(0);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a tooltip follows its trigger and keeps the words that were there', async () => {
    const { page, problems } = await load(browser, script, { story: 'tips' });
    const trigger = page.getByRole('button', { name: 'trigger' });
    const tip = page.getByRole('tooltip');
    for (const round of [0, 1]) {
      await page.evaluate(`set({ round: ${round} })`);
      const ids = (await trigger.getAttribute('aria-describedby'))!.split(' ');
      expect([ids.length, ids[0]]).toEqual([2, 'more']);
      await trigger.hover();
      await expect.poll(() => tip.isVisible()).toBe(true);
      await page.mouse.move(800, 800);
      await expect.poll(() => tip.isVisible()).toBe(false);
    }
    expect(problems).toEqual([]);
    await page.close();
  });
});
