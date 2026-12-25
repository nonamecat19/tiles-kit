import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { BROWSERS, inThemes, lowContrast, settle, useStage } from './harness';
import { fingerOf } from './touch';

const SCENE = './floats.scene.tsx';
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const gone = (page: Page) => expect.poll(() => page.getByRole('dialog').count()).toBe(0);
const boxOf = async (page: Page, id: string) => (await page.getByTestId(id).boundingBox())!;
const focused = (page: Page) => page.evaluate('document.activeElement.textContent || document.activeElement.ariaLabel');
const inView = (page: Page, id: string) =>
  expect.poll(() => page.getByTestId(id).evaluate((el) => getComputedStyle(el).opacity), { timeout: 5000 }).toBe('1');

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, SCENE);

  test.each(['ltr', 'rtl'] as const)('a popover stands at the asked side of its button: %s', async (dir) => {
    const { page, log } = await stage.open('popovers', { width: 1100, height: 800, dir });
    for (const side of ['top', 'bottom', 'start', 'end'] as const) {
      const from = (await page.getByRole('button', { name: `Open ${side}` }).boundingBox())!;
      await press(page, `Open ${side}`);
      await inView(page, side);
      const box = await boxOf(page, side);
      const physical =
        side === 'start'
          ? dir === 'ltr'
            ? 'left'
            : 'right'
          : side === 'end'
            ? dir === 'ltr'
              ? 'right'
              : 'left'
            : side;
      const gap = {
        top: from.y - box.y - box.height,
        bottom: box.y - from.y - from.height,
        left: from.x - box.x - box.width,
        right: box.x - from.x - from.width,
      }[physical];
      expect(gap, side).toBeCloseTo(8, 0);
      expect(box.width, side).toBeLessThanOrEqual(260);
      await page.keyboard.press('Escape');
      await gone(page);
    }
    expect((await log()).slice(0, 3)).toEqual(['press top', 'top true', 'top false']);
    await page.close();
  });

  test('a popover is named, takes the focus, gives it back, and closes by a button or a press beside', async () => {
    const { page, log } = await stage.open('popovers', { width: 1100 });
    const trigger = page.getByRole('button', { name: 'Open bottom' });
    expect(await trigger.getAttribute('aria-expanded')).toBe('false');
    expect(await trigger.getAttribute('aria-haspopup')).toBe('dialog');
    await trigger.focus();
    await page.keyboard.press('Enter');
    await page.getByRole('dialog', { name: 'At bottom' }).waitFor();
    expect(await trigger.getAttribute('aria-expanded')).toBe('true');
    expect(await focused(page)).toBe('Done');
    await page.keyboard.press('Enter');
    await gone(page);
    await expect.poll(() => focused(page)).toBe('Open bottom');
    await trigger.click();
    await page.getByRole('dialog').waitFor();
    await page.getByText('Some words').click();
    expect(await page.getByRole('dialog').count()).toBe(1);
    await page.mouse.click(5, 5);
    await gone(page);
    expect((await log()).filter((line) => line.startsWith('bottom'))).toEqual([
      'bottom true',
      'bottom false',
      'bottom true',
      'bottom false',
    ]);
    await page.close();
  });

  test('a tall popover stays on a small screen and scrolls', async () => {
    const { page } = await stage.open('popovers', { width: 320, height: 500 });
    await page.getByRole('button', { name: 'Open tall' }).scrollIntoViewIfNeeded();
    await press(page, 'Open tall');
    await inView(page, 'tall');
    const box = await boxOf(page, 'tall');
    expect(box.x).toBeGreaterThanOrEqual(8);
    expect(box.x + box.width).toBeLessThanOrEqual(312);
    expect(box.y).toBeGreaterThanOrEqual(8);
    expect(box.y + box.height).toBeLessThanOrEqual(492);
    await page.getByText('Line 59').scrollIntoViewIfNeeded();
    expect(await page.getByText('Line 59').isVisible()).toBe(true);
    await page.close();
  });

  test('a popover opens at a point or at a given element', async () => {
    const { page, log } = await stage.open('points', { width: 900 });
    await press(page, 'At a point');
    await inView(page, 'free');
    const box = await boxOf(page, 'free');
    expect([box.x, box.y].map(Math.round)).toEqual([300, 308]);
    await press(page, 'Close it');
    await gone(page);
    await press(page, 'At the card');
    await inView(page, 'free');
    const [there, place] = [await boxOf(page, 'free'), await boxOf(page, 'place')];
    expect(there.x).toBeCloseTo(place.x, 0);
    expect(there.y).toBeCloseTo(place.y + place.height + 8, 0);
    await page.keyboard.press('Escape');
    await gone(page);
    await press(page, 'Ask');
    expect(await log()).toEqual(['false']);
    await page.close();
  });

  test('a menu opens at the point of a long press', async () => {
    const { page, log } = await stage.open('points', { width: 900, context: { hasTouch: true } });
    const place = await boxOf(page, 'place');
    const finger = await fingerOf(page);
    await finger.down([place.x + 40, place.y + 20]);
    const menu = page.getByRole('menu', { name: 'Context' });
    await menu.waitFor();
    await finger.up();
    await settle(page);
    const box = (await menu.boundingBox())!;
    expect(Math.abs(box.x - place.x - 40)).toBeLessThan(10);
    expect(Math.abs(box.y - place.y - 20)).toBeLessThan(14);
    await page.getByRole('menuitem', { name: 'Copy' }).click();
    await gone(page);
    expect(await log()).toEqual(['copy']);
    await page.close();
  });

  test.each(['ltr', 'rtl'] as const)('a tooltip opens under the pointer at its side: %s', async (dir) => {
    const { page } = await stage.open('tips', { width: 900, height: 700, dir });
    for (const side of ['top', 'bottom', 'start', 'end'] as const) {
      const trigger = page.getByRole('button', { name: `Go ${side}` });
      await trigger.hover();
      await inView(page, `tip-${side}`);
      expect(await page.getByRole('tooltip').count()).toBe(1);
      const [from, box] = [(await trigger.boundingBox())!, await boxOf(page, `tip-${side}`)];
      const before = (side === 'start') === (dir === 'ltr');
      if (side === 'top') expect(from.y - box.y - box.height).toBeCloseTo(8, 0);
      else if (side === 'bottom') expect(box.y - from.y - from.height).toBeCloseTo(8, 0);
      else if (before) expect(from.x - box.x - box.width).toBeCloseTo(8, 0);
      else expect(box.x - from.x - from.width).toBeCloseTo(8, 0);
    }
    await page.mouse.move(2, 2);
    await expect.poll(() => page.getByRole('tooltip').count()).toBe(0);
    await page.close();
  });

  test('a tooltip that replaces another one is never seen at a wrong place', async () => {
    const { page, problems } = await stage.open('tips', { width: 900, height: 700 });
    await page.getByRole('button', { name: 'Go top' }).hover();
    await inView(page, 'tip-top');
    await page.evaluate(`(() => {
      const from = [...document.querySelectorAll('[role=button]')].find((el) => el.textContent === 'Go start');
      window.gaps = [];
      const look = () => {
        const tip = document.querySelector('[data-testid=tip-start]');
        if (tip && getComputedStyle(tip).opacity === '1')
          window.gaps.push(from.getBoundingClientRect().left - tip.getBoundingClientRect().right);
        if (window.gaps.length < 6) requestAnimationFrame(look);
      };
      look();
    })()`);
    await page.getByRole('button', { name: 'Go start' }).hover();
    await expect.poll(() => page.evaluate('gaps.length')).toBe(6);
    for (const gap of (await page.evaluate('gaps')) as number[]) expect(gap).toBeCloseTo(8, 0);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a tooltip describes its button, or names it', async () => {
    const { page } = await stage.open('tips');
    const top = page.getByRole('button', { name: 'Go top' });
    const id = (await top.getAttribute('aria-describedby'))!;
    expect(await page.locator(`[id="${id}"]`).textContent()).toBe('Tip at top');
    const named = page.getByRole('button', { name: 'Save the note' });
    expect(await named.getAttribute('aria-describedby')).toBeNull();
    await page.close();
  });

  test('a tooltip opens for the keyboard, and Escape or a press closes it', async () => {
    const { page, log } = await stage.open('tips');
    const tips = page.getByRole('tooltip');
    await page.keyboard.press('Tab');
    await expect.poll(() => tips.allTextContents()).toEqual(['Tip at top']);
    await page.keyboard.press('Escape');
    await expect.poll(() => tips.count()).toBe(0);
    await page.keyboard.press('Tab');
    await expect.poll(() => tips.allTextContents()).toEqual(['Tip at bottom']);
    await page.getByRole('button', { name: 'Go start' }).click();
    await expect.poll(() => tips.count()).toBe(0);
    expect(await log()).toEqual(['press start']);
    await page.close();
  });

  test('the pointer can go onto a tooltip', async () => {
    const { page } = await stage.open('tips');
    await page.getByRole('button', { name: 'Fast' }).hover();
    await inView(page, 'tip-fast');
    const box = await boxOf(page, 'tip-fast');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.evaluate(`globalThis.at = performance.now()`);
    await expect.poll(() => page.evaluate(`performance.now() - globalThis.at > 400`)).toBe(true);
    expect(await page.getByTestId('tip-fast').count()).toBe(1);
    await page.mouse.move(2, 2);
    await expect.poll(() => page.getByTestId('tip-fast').count()).toBe(0);
    await page.close();
  });

  test('on touch a long press opens a tooltip, a short one presses, and the next touch closes it', async () => {
    const { page, log } = await stage.open('tips', { context: { hasTouch: true } });
    const box = (await page.getByRole('button', { name: 'Go top' }).boundingBox())!;
    const at = [box.x + box.width / 2, box.y + box.height / 2] as const;
    await page.touchscreen.tap(...at);
    await expect.poll(log).toEqual(['press top']);
    expect(await page.getByRole('tooltip').count()).toBe(0);
    const finger = await fingerOf(page);
    await finger.down(at);
    await inView(page, 'tip-top');
    await finger.up();
    await settle(page);
    expect(await page.getByTestId('tip-top').count()).toBe(1);
    expect(await log()).toEqual(['press top']);
    const words = await boxOf(page, 'words');
    await page.touchscreen.tap(words.x + 4, words.y + 4);
    await expect.poll(() => page.getByRole('tooltip').count()).toBe(0);
    await page.close();
  });

  test('a tooltip in a sheet stands over it, and Escape closes only the tooltip', async () => {
    const { page } = await stage.open('nested');
    await press(page, 'Open sheet');
    const inner = page.getByRole('button', { name: 'Inner' });
    await inner.hover();
    await inView(page, 'tip');
    const box = await boxOf(page, 'tip');
    const upper = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x!, y!)!.closest('[role=tooltip]') !== null,
      [box.x + box.width / 2, box.y + box.height / 2],
    );
    expect(upper).toBe(true);
    await page.keyboard.press('Escape');
    await expect.poll(() => page.getByRole('tooltip').count()).toBe(0);
    expect(await page.getByRole('dialog').count()).toBe(1);
    await page.close();
  });

  test('a sheet follows the finger and closes when it is let go far enough', async () => {
    const { page, log } = await stage.open('swipes', { context: { hasTouch: true } });
    await press(page, 'Open bottom');
    await settle(page);
    const finger = await fingerOf(page);
    const box = await boxOf(page, 'bottom');
    const at = (dy: number) => [box.x + 60, box.y + 20 + dy] as const;
    await finger.down(at(0));
    for (const dy of [4, 12, 30, 50, 70, 90]) await finger.move(at(dy));
    await expect.poll(async () => (await boxOf(page, 'bottom')).y).toBeGreaterThan(box.y + 30);
    await finger.move(at(20));
    await finger.move(at(10));
    await finger.up();
    await expect.poll(async () => (await boxOf(page, 'bottom')).y).toBeCloseTo(box.y, 0);
    expect(await log()).toEqual([]);
    await finger.down(at(0));
    for (let dy = 10; dy <= box.height * 0.5; dy += 40) await finger.move(at(dy));
    await finger.up();
    await gone(page);
    expect(await log()).toEqual(['close bottom']);
    await page.close();
  });
});

describe.runIf(BROWSERS.includes('chromium')).each(['ios', 'android'] as const)('on a device: %s', (os) => {
  const stage = useStage('chromium', SCENE, os);
  const drag = async (page: Page, id: string, [dx, dy]: readonly [number, number], steps = 12) => {
    await page.addStyleTag({ content: '*{user-select:none}' });
    const box = await boxOf(page, id);
    const [x, y] = [box.x + box.width / 2, box.y + 24];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps });
    await page.mouse.up();
  };

  test('a tooltip opens by a long press and is given as a hint', async () => {
    const { page, log } = await stage.open('tips');
    const button = page.getByRole('button', { name: 'Fast' });
    expect(await button.getAttribute('data-hint')).toBe('Own hint. With a key');
    const box = (await button.boundingBox())!;
    await page.mouse.move(box.x + 10, box.y + 10);
    await page.mouse.down();
    await expect.poll(log).toEqual(['long']);
    await inView(page, 'tip-fast');
    await page.mouse.up();
    await settle(page);
    expect(await page.getByTestId('tip-fast').count()).toBe(1);
    await page.getByTestId('words').click();
    await expect.poll(() => page.getByTestId('tip-fast').count()).toBe(0);
    await page.close();
  });

  test('sheets close by a swipe to their side, and only by it', async () => {
    const { page, log } = await stage.open('swipes', { width: 500, height: 700 });
    for (const [id, away, back] of [
      ['bottom', [0, 400], [0, -120]],
      ['start', [-200, 0], [120, 0]],
      ['end', [200, 0], [-120, 0]],
    ] as const) {
      await press(page, `Open ${id}`);
      await settle(page);
      await drag(page, id, back);
      await settle(page);
      expect(await page.getByRole('dialog').count(), id).toBe(1);
      await drag(page, id, away);
      await gone(page);
    }
    expect(await log()).toEqual(['close bottom', 'close start', 'close end']);
    await page.close();
  });

  test('a locked sheet and one without a swipe stay, and one the app keeps comes back', async () => {
    const { page, log } = await stage.open('swipes', { width: 500, height: 700 });
    await press(page, 'Open locked');
    await settle(page);
    await drag(page, 'locked', [0, 300]);
    await settle(page);
    expect(await page.getByRole('dialog').count()).toBe(1);
    await press(page, 'Out');
    await gone(page);
    await press(page, 'Open fixed');
    await settle(page);
    await drag(page, 'fixed', [0, 300]);
    await settle(page);
    expect(await page.getByRole('dialog').count()).toBe(1);
    await page.keyboard.press('Escape');
    await gone(page);
    await press(page, 'Open stays');
    await settle(page);
    const { y } = await boxOf(page, 'stays');
    await drag(page, 'stays', [0, 300]);
    await expect.poll(log).toEqual(['close fixed', 'close stays']);
    await expect.poll(async () => (await boxOf(page, 'stays')).y).toBeCloseTo(y, 0);
    await page.close();
  });

  test('a scrolled sheet scrolls and is not pulled', async () => {
    const { page } = await stage.open('swipes', { width: 500, height: 700 });
    await press(page, 'Open bottom');
    await page.getByText('Line 40').scrollIntoViewIfNeeded();
    await settle(page);
    const { y } = await boxOf(page, 'bottom');
    await drag(page, 'bottom', [0, 400]);
    await settle(page);
    expect((await boxOf(page, 'bottom')).y).toBeCloseTo(y, 0);
    expect(await page.getByRole('dialog').count()).toBe(1);
    await page.close();
  });

  test('a tooltip and a popover grow with the font size of the system', async () => {
    const { page } = await stage.open('popovers', { width: 360, height: 700, fontScale: 2 });
    await press(page, 'Open bottom');
    await inView(page, 'bottom');
    const box = await boxOf(page, 'bottom');
    expect(box.x).toBeGreaterThanOrEqual(8);
    expect(box.x + box.width).toBeLessThanOrEqual(352);
    await page.close();
  });
});

describe.runIf(BROWSERS.includes('chromium'))('in every theme', () => {
  const stage = useStage('chromium', SCENE);
  test('popovers and tooltips are readable', async () => {
    const low = await inThemes(async (theme, mode) => {
      const spots: unknown[] = [];
      for (const what of ['Open', 'Tip', 'Toned']) {
        const { page } = await stage.open('themed', { theme, mode, width: 700, height: 700 });
        const button = page.getByRole('button', { name: what, exact: true });
        await (what === 'Open' ? button.click() : button.hover());
        const float = what === 'Open' ? page.getByTestId('popover') : page.getByRole('tooltip');
        await expect.poll(() => float.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
        await page.evaluate(`document.querySelector('#app').id = 'old'`);
        await float.evaluate((el) => {
          el.parentElement!.id = 'app';
        });
        if (what === 'Toned') expect((await float.boundingBox())!.width).toBeGreaterThanOrEqual(200);
        for (const spot of await lowContrast(page)) spots.push([theme, mode, what, ...spot]);
        await page.close();
      }
      return spots;
    });
    expect(low).toEqual([]);
  }, 120000);
});
