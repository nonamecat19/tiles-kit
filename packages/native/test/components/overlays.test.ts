import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { BROWSERS, inThemes, lowContrast, settle, useStage } from './harness';

const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const focused = (page: Page) => page.evaluate('document.activeElement.textContent || document.activeElement.ariaLabel');
const gone = (page: Page) => expect.poll(() => page.locator('[role=dialog],[role=alertdialog]').count()).toBe(0);

const boxOf = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((el) => {
    const { left, top, right, bottom } = el.getBoundingClientRect();
    return [left, top, right, bottom];
  });
const skinOf = (page: Page) =>
  page.getByTestId('grown').evaluate((el) => {
    const [skin, content] = [...el.children] as HTMLElement[];
    const { left, top, right, bottom } = skin!.getBoundingClientRect();
    const veil = document.querySelector<HTMLElement>('[data-testid="tk-veil"]')!;
    const seen = [skin!, content!, veil].map((one) => Number(getComputedStyle(one).opacity));
    return { box: [left, top, right, bottom], seen };
  });
const away = (one: number[], other: number[]) => Math.max(...one.map((v, i) => Math.abs(v - other[i]!)));

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, './overlays.scene.tsx');

  test.each(['reduce', 'no-preference'] as const)(
    'a dialog is named, keeps the focus and gives it back: motion %s',
    async (reducedMotion) => {
      const { page, log } = await stage.open('dialogs', { context: { reducedMotion } });
      await press(page, 'Open plain');
      const dialog = page.getByRole('dialog', { name: 'Delete the note' });
      await dialog.waitFor();
      expect(await dialog.getAttribute('aria-modal')).toBe('true');
      expect(await focused(page)).toBe('Close');
      for (let i = 0; i < 7; i++) {
        await page.keyboard.press('Tab');
        expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
      }
      await page.keyboard.press('Escape');
      await gone(page);
      await expect.poll(() => focused(page)).toBe('Open plain');
      expect(await log()).toEqual(['plain closed', 'plain gone']);
      await page.close();
    },
  );

  test('a dialog grows out of its button and shrinks into it, also when it is stopped on the way', async () => {
    const { page, log } = await stage.open('flights', { context: { reducedMotion: 'no-preference' } });
    await page.clock.install();
    await page.clock.pauseAt(Date.now() + 1000);
    const source = await boxOf(page, 'source');
    await press(page, 'Grow');
    await page.getByRole('dialog').waitFor({ state: 'attached' });
    const step = async (time: number) => {
      await page.clock.runFor(time);
      return skinOf(page);
    };
    await expect.poll(async () => away((await step(2)).box, source)).toBeLessThan(4);
    expect((await skinOf(page)).seen.every((one) => one < 0.1)).toBe(true);
    const half = await step(100);
    const whole = await step(3000);
    expect(whole.seen).toEqual([1, 1, 1]);
    expect(away(whole.box, await boxOf(page, 'grown'))).toBeLessThan(0.5);
    const far = away(source, whole.box);
    expect(away(half.box, source)).toBeGreaterThan(far * 0.1);
    expect(away(half.box, whole.box)).toBeGreaterThan(far * 0.02);

    await press(page, 'Shrink');
    const back = await step(60);
    expect(away(back.box, whole.box)).toBeGreaterThan(far * 0.05);
    expect(away(back.box, source)).toBeGreaterThan(far * 0.02);
    await page.getByTestId('source').evaluate((el) => (el as HTMLElement).click());
    const again = await step(17);
    expect(away(again.box, back.box)).toBeLessThan(far * 0.5);
    expect(away((await step(3000)).box, whole.box)).toBeLessThan(0.5);
    expect(await log()).toEqual([]);

    await press(page, 'Shrink');
    await page.clock.runFor(3000);
    expect(await page.getByRole('dialog').count()).toBe(0);
    await expect.poll(log).toEqual(['gone']);
    await page.clock.resume();
    await expect.poll(() => focused(page)).toBe('Grow');
    await page.close();
  });

  test('with reduced motion a dialog does not grow', async () => {
    const { page } = await stage.open('flights');
    await page.clock.install();
    await page.clock.pauseAt(Date.now() + 1000);
    await press(page, 'Grow');
    await page.getByRole('dialog').waitFor();
    const { box, seen } = await skinOf(page);
    expect(seen).toEqual([1, 1, 1]);
    expect(away(box, await boxOf(page, 'grown'))).toBeLessThan(0.5);
    await press(page, 'Shrink');
    await gone(page);
    await page.close();
  });

  test('a close button gives its value, a press beside closes, and a press inside does not', async () => {
    const { page, log } = await stage.open('dialogs');
    await press(page, 'Open plain');
    await press(page, 'Delete');
    await gone(page);
    await press(page, 'Open plain');
    await page.getByText('It cannot be returned').click();
    expect(await page.getByRole('dialog').count()).toBe(1);
    await page.mouse.click(5, 5);
    await gone(page);
    expect(await log()).toEqual(['plain delete', 'plain gone', 'plain closed', 'plain gone']);
    await page.close();
  });

  test('Escape closes only the upper dialog', async () => {
    const { page } = await stage.open('dialogs');
    await press(page, 'Open plain');
    await press(page, 'Inner');
    await page.getByRole('heading', { name: 'Inner dialog' }).waitFor();
    await page.keyboard.press('Escape');
    await expect.poll(() => page.getByRole('heading', { name: 'Inner dialog' }).count()).toBe(0);
    expect(await page.getByRole('heading', { name: 'Delete the note' }).count()).toBe(1);
    await expect.poll(() => focused(page)).toBe('Inner');
    await page.close();
  });

  test('a locked dialog stays, and a firm one ignores only the press beside', async () => {
    const { page } = await stage.open('dialogs');
    await press(page, 'Open locked');
    await page.keyboard.press('Escape');
    await page.mouse.click(5, 5);
    await settle(page);
    expect(await page.getByRole('dialog', { name: 'Locked' }).count()).toBe(1);
    await press(page, 'Leave');
    await gone(page);
    await press(page, 'Open firm');
    await page.mouse.click(5, 5);
    await settle(page);
    expect(await page.getByRole('dialog', { name: 'Firm' }).count()).toBe(1);
    await page.keyboard.press('Escape');
    await gone(page);
    await page.close();
  });

  test('a field with autoFocus takes the focus, and the button gets it back', async () => {
    const { page } = await stage.open('dialogs');
    await press(page, 'Open input');
    expect(await page.getByRole('dialog', { name: 'Rename' }).count()).toBe(1);
    await page.getByRole('textbox', { name: 'Name' }).fill('a');
    await page.keyboard.press('Escape');
    await gone(page);
    await expect.poll(() => focused(page)).toBe('Open input');
    await page.close();
  });

  test('a long dialog scrolls and stays on the screen', async () => {
    const { page } = await stage.open('dialogs', { width: 340, height: 420 });
    await press(page, 'Open long');
    const box = (await page.getByTestId('long').boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(15);
    expect(box.y + box.height).toBeLessThanOrEqual(405);
    expect(box.width).toBe(308);
    await press(page, 'Last');
    await gone(page);
    await page.close();
  });

  test.each(['ltr', 'rtl'] as const)('sheets stand at their sides: %s', async (dir) => {
    const { page } = await stage.open('dialogs', { width: 800, height: 600, dir });
    const box = async (side: string) => {
      await press(page, `Open ${side}`);
      const found = (await page.getByTestId(side).boundingBox())!;
      await page.keyboard.press('Escape');
      await gone(page);
      return found;
    };
    const bottom = await box('bottom');
    expect(bottom.y + bottom.height).toBe(572);
    const [start, end] = [await box('start'), await box('end')];
    const [left, right] = dir === 'ltr' ? [start, end] : [end, start];
    expect(left.x).toBe(8);
    expect(right.x + right.width).toBe(792);
    for (const { y, height } of [start, end]) expect([y, y + height]).toEqual([18, 572]);
    await page.close();
  });

  test('a question calls one of its two answers', async () => {
    const { page, log } = await stage.open('dialogs');
    await press(page, 'Open confirm');
    const dialog = page.getByRole('alertdialog', { name: 'Leave the family?' });
    const described = await dialog.getAttribute('aria-describedby');
    expect(await page.locator(`[id="${described}"]`).textContent()).toBe('You will lose access');
    await press(page, 'Leave');
    await gone(page);
    await press(page, 'Open confirm');
    await page.keyboard.press('Escape');
    await gone(page);
    await press(page, 'Open busy');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'OK' }).click({ force: true });
    await settle(page);
    expect(await page.getByRole('alertdialog').count()).toBe(1);
    expect(await log()).toEqual(['confirmed', 'canceled']);
    await page.close();
  });

  test('a menu on a wide screen floats at its button and follows the keys', async () => {
    const { page, log } = await stage.open('menus', { width: 800 });
    const trigger = page.getByRole('button', { name: 'Actions' });
    expect(await trigger.getAttribute('aria-haspopup')).toBe('menu');
    await trigger.focus();
    await page.keyboard.press('Enter');
    const menu = page.getByRole('menu', { name: 'Note' });
    await menu.waitFor();
    await settle(page);
    const [from, box] = [(await trigger.boundingBox())!, (await menu.boundingBox())!];
    expect(box.y).toBeGreaterThan(from.y + from.height);
    expect(Math.abs(box.x - from.x)).toBeLessThan(10);
    expect(await focused(page)).toBe('Open');
    const keys: [string, string][] = [
      ['ArrowDown', 'ShareTo the family'],
      ['ArrowDown', 'DeleteDel'],
      ['End', 'By date'],
      ['ArrowDown', 'Open'],
      ['ArrowUp', 'By date'],
      ['s', 'ShareTo the family'],
      ['s', 'Show done'],
    ];
    for (const [key, text] of keys) {
      await page.keyboard.press(key);
      expect(await focused(page), key).toBe(text);
    }
    await page.keyboard.press('Space');
    await expect.poll(() => page.getByTestId('state').textContent()).toBe('true name');
    expect(await menu.count()).toBe(1);
    await page.keyboard.press('Space');
    await expect.poll(() => page.getByTestId('state').textContent()).toBe('false name');
    await page.keyboard.press('Enter');
    await gone(page);
    expect(await page.getByTestId('state').textContent()).toBe('true name');
    await expect.poll(() => focused(page)).toBe('Actions');
    await trigger.click();
    expect(await page.getByRole('menuitemcheckbox', { name: 'Show done', checked: true }).count()).toBe(1);
    expect(await page.getByRole('menuitemradio', { name: 'By name', checked: true }).count()).toBe(1);
    await page.getByRole('menuitem', { name: 'Print' }).click({ force: true });
    expect(await page.getByRole('menu').count()).toBe(1);
    await page.keyboard.press('Escape');
    await gone(page);
    await trigger.click();
    await expect.poll(() => focused(page)).toBe('Open');
    await page.keyboard.press('Tab');
    await gone(page);
    await trigger.click();
    await page.mouse.click(700, 700);
    await gone(page);
    expect((await log()).filter((line) => line === 'menu true').length).toBe(4);
    expect(await log()).not.toContain('off');
    await page.close();
  });

  test.each(['ltr', 'rtl'] as const)('a menu keeps to the end of its button and opens up when low: %s', async (dir) => {
    const { page } = await stage.open('menus', { width: 700, height: 600, dir });
    for (const label of ['Right', 'Low']) {
      const trigger = page.getByRole('button', { name: label });
      const from = (await trigger.boundingBox())!;
      await trigger.click();
      await settle(page);
      const box = (await page.getByRole('menu').boundingBox())!;
      const [edge, near] =
        (dir === 'ltr') === (label === 'Low') ? [box.x, from.x] : [box.x + box.width, from.x + from.width];
      expect(Math.abs(edge - near), label).toBeLessThan(10);
      if (label === 'Low') expect(box.y + box.height).toBeLessThan(from.y);
      await page.keyboard.press('Escape');
      await gone(page);
    }
    await page.close();
  });

  test('on a narrow screen a menu is a sheet, and an item can open a dialog', async () => {
    const { page } = await stage.open('menus', { width: 390, context: { reducedMotion: 'no-preference' } });
    await press(page, 'Actions');
    await page.getByRole('heading', { name: 'Note' }).waitFor();
    expect(await page.getByRole('menu').getByRole('menuitem').count()).toBe(4);
    await page.getByRole('menuitem', { name: /Share/ }).click();
    await page.getByRole('dialog', { name: 'Share it' }).waitFor();
    await expect.poll(() => page.getByRole('dialog').count()).toBe(1);
    await expect.poll(() => focused(page)).toBe('Close');
    await page.keyboard.press('Escape');
    await gone(page);
    await expect.poll(() => focused(page)).toBe('Actions');
    await page.close();
  });

  test('a notification is announced, waits in a queue and says why it closed', async () => {
    const { page, log } = await stage.open('toasts');
    await press(page, 'Save');
    const toast = page.getByRole('group', { name: 'Saved' });
    await toast.waitFor();
    await expect.poll(() => page.getByRole('status').textContent()).toBe('Done: Saved. All is in place');
    expect(await toast.getByRole('img', { name: 'Done' }).count()).toBe(1);
    await press(page, 'Update');
    await page.getByRole('group', { name: 'Saved twice' }).waitFor();
    await press(page, 'Save');
    await press(page, 'Save');
    expect(await page.getByRole('region', { name: 'Notifications' }).getByRole('group').count()).toBe(2);
    await press(page, 'Delete');
    expect(await page.getByRole('group').count()).toBe(3);
    await expect.poll(() => page.getByRole('alert').textContent()).toBe('Error: Deleted');
    await press(page, 'Undo');
    await page.getByRole('group').first().getByRole('button', { name: 'Close' }).click();
    expect(await page.getByRole('group').count()).toBe(2);
    await press(page, 'Clear');
    expect(await page.getByRole('group').count()).toBe(0);
    expect(await log()).toEqual(['undo', 'action', 'close', 'clear', 'clear']);
    await page.close();
  });

  test('a notification leaves by itself, but not under the pointer', async () => {
    const { page, log } = await stage.open('toasts');
    await page.clock.install();
    await page.clock.pauseAt(Date.now() + 1000);
    await press(page, 'Quick');
    await page.clock.runFor(100);
    await page.getByRole('group').hover();
    await page.clock.runFor(700);
    expect(await page.getByRole('group').count()).toBe(1);
    await page.mouse.move(5, 5);
    await page.clock.runFor(200);
    expect(await page.getByRole('group').count()).toBe(1);
    await page.clock.runFor(150);
    expect(await page.getByRole('group').count()).toBe(0);
    expect(await log()).toEqual(['timeout']);
    await page.close();
  });

  test('Escape closes a focused notification and gives the focus back', async () => {
    const { page, log } = await stage.open('toasts');
    await press(page, 'Save');
    await press(page, 'Focus');
    expect(await page.getByRole('group').evaluate((el) => el === document.activeElement)).toBe(true);
    await page.keyboard.press('Escape');
    await expect.poll(() => page.getByRole('group').count()).toBe(0);
    expect(await focused(page)).toBe('Focus');
    expect(await log()).toEqual(['close']);
    await page.close();
  });

  test('notifications move over an open dialog, and their Escape leaves it open', async () => {
    const { page } = await stage.open('toasts');
    await press(page, 'Save');
    await press(page, 'Dialog');
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    await press(page, 'Notify');
    expect(await dialog.getByRole('group').count()).toBe(2);
    await expect.poll(() => dialog.getByRole('status').textContent()).toContain('Inside');
    await dialog.getByRole('group').last().getByRole('button').focus();
    await page.keyboard.press('Escape');
    await expect.poll(() => dialog.getByRole('group').count()).toBe(1);
    expect(await dialog.count()).toBe(1);
    await press(page, 'Close dialog');
    await gone(page);
    expect(await page.getByRole('group').count()).toBe(1);
    await page.close();
  });

  test('the stack keeps to its place and to the insets', async () => {
    for (const scene of ['toasts', 'top']) {
      const { page } = await stage.open(scene, { width: 360, height: 700 });
      await press(page, 'Save');
      const box = (await page.getByRole('group').boundingBox())!;
      expect([box.x, box.width]).toEqual([16, 328]);
      expect(scene === 'top' ? box.y : 700 - box.y - box.height).toBe(46);
      await page.close();
    }
  });

  test.runIf(name === 'chromium')(
    'overlays are readable in every theme',
    async () => {
      const inside = async (page: Page) => {
        await page.evaluate(`document.querySelector('[role=dialog]').parentElement.id = 'app'`);
        await page.evaluate(`document.querySelector('#app').remove()`);
      };
      const low = await inThemes(async (theme, mode) => {
        const spots: unknown[] = [];
        for (const [scene, button] of [
          ['dialogs', 'Open plain'],
          ['menus', 'Actions'],
        ] as const) {
          const { page } = await stage.open(scene, { theme, mode, width: 760, height: 700 });
          await press(page, button);
          await settle(page);
          await inside(page);
          for (const spot of await lowContrast(page)) spots.push([theme, mode, scene, ...spot]);
          await page.close();
        }
        return spots;
      });
      expect(low).toEqual([]);
    },
    120000,
  );
});

describe.runIf(BROWSERS.includes('chromium')).each(['ios', 'android'] as const)('on a device: %s', (os) => {
  const stage = useStage('chromium', './overlays.scene.tsx', os);
  test('a dialog grows out of the button that was pressed', async () => {
    const { page, log } = await stage.open('flights', { context: { reducedMotion: 'no-preference' } });
    await page.clock.install();
    await page.clock.pauseAt(Date.now() + 1000);
    const source = await boxOf(page, 'source');
    await press(page, 'Grow');
    await page.getByRole('dialog').waitFor({ state: 'attached' });
    const near = async () => {
      await page.clock.runFor(2);
      return away((await skinOf(page)).box, source);
    };
    await expect.poll(near).toBeLessThan(4);
    await page.clock.runFor(3000);
    expect(away((await skinOf(page)).box, await boxOf(page, 'grown'))).toBeLessThan(0.5);
    await press(page, 'Shrink');
    await page.clock.runFor(3000);
    expect(await page.getByRole('dialog').count()).toBe(0);
    expect(await log()).toEqual(['gone']);
    await page.close();
  });
});
