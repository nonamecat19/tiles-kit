import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { BROWSERS, inThemes, lowContrast, settle, useStage } from './harness';

const SCENE = './bars.scene.tsx';
const itemsOf = (page: Page, name: string) => page.getByRole('list', { name }).getByRole('listitem');
const focused = (page: Page) => page.evaluate('document.activeElement?.getAttribute("aria-label")');
const ready = (page: Page) => itemsOf(page, '').first().waitFor();
const visible = (page: Page, text: string | RegExp) =>
  page.getByText(text, { exact: true }).evaluateAll(
    (all) =>
      all.filter((el) => {
        for (let one: Element | null = el; one; one = one.parentElement)
          if (getComputedStyle(one).opacity === '0') return false;
        return true;
      }).length,
  );
const shapeOf = (page: Page, name: string) =>
  page.getByLabel(name, { exact: true }).evaluate((el) => {
    const bar = [...el.querySelectorAll<HTMLElement>('*')].find(
      (one) => getComputedStyle(one).transformOrigin !== '' && one.style.transform.includes('scale'),
    )!;
    const { x, y, width, height } = bar.getBoundingClientRect();
    return { x, y, width, height };
  });

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, SCENE);

  test('every bar is named with its value, and wrong values are said', async () => {
    const { page } = await stage.open('odd');
    const items = itemsOf(page, 'Odd');
    await items.first().waitFor();
    expect(await items.evaluateAll((all) => all.map((el) => el.getAttribute('aria-label')))).toEqual([
      'Good: 30',
      'Zero: 0',
      'Minus: -20',
      'Unknown: No data',
    ]);
    const [good, zero, minus] = [
      await shapeOf(page, 'Good: 30'),
      await shapeOf(page, 'Zero: 0'),
      await shapeOf(page, 'Minus: -20'),
    ];
    expect(good.y + good.height).toBeCloseTo(minus.y, 0);
    expect(good.height / minus.height).toBeCloseTo(1.5, 1);
    expect(zero.height).toBeCloseTo(3, 0);
    await page.close();
  });

  test('without data it says so', async () => {
    const { page } = await stage.open('none');
    await expect.poll(() => visible(page, 'Nothing yet')).toBe(1);
    await page.close();
  });

  test.each(['ltr', 'rtl'] as const)('one tab stop, the arrows walk and show the value: %s', async (dir) => {
    const { page } = await stage.open('plain', { dir });
    await ready(page);
    await page.keyboard.press('Tab');
    expect(await focused(page)).toBe('Jan: €420.00');
    await expect.poll(() => visible(page, '€420.00')).toBe(1);
    await page.keyboard.press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft');
    await expect.poll(() => focused(page)).toBe('Feb: €380.00');
    await page.keyboard.press('End');
    await expect.poll(() => focused(page)).toBe('Jul: €470.00');
    await page.keyboard.press('Home');
    await expect.poll(() => focused(page)).toBe('Jan: €420.00');
    await page.keyboard.press('Escape');
    await expect.poll(() => visible(page, '€420.00')).toBe(0);
    await page.keyboard.press('Tab');
    expect(await page.locator('#app :focus').count()).toBe(0);
    const [first, last] = [await shapeOf(page, 'Jan: €420.00'), await shapeOf(page, 'Jul: €470.00')];
    expect(first.x < last.x).toBe(dir === 'ltr');
    await page.close();
  });

  test('the pointer shows the full value, only the highest is written before', async () => {
    const { page } = await stage.open('plain');
    await ready(page);
    expect(await visible(page, '910')).toBe(1);
    expect(await visible(page, '420')).toBe(0);
    await page.getByLabel('May: €130.00').hover();
    await expect.poll(() => visible(page, '€130.00')).toBe(1);
    await page.mouse.move(1, 1);
    await expect.poll(() => visible(page, '€130.00')).toBe(0);
    await page.close();
  });

  test('a touch shows the value and the next one hides it', async () => {
    const { page } = await stage.open('plain', { context: { hasTouch: true } });
    await ready(page);
    const box = (await page.getByLabel('May: €130.00').boundingBox())!;
    await page.touchscreen.tap(box.x + box.width / 2, box.y + 40);
    await expect.poll(() => visible(page, '€130.00')).toBe(1);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + 40);
    await expect.poll(() => visible(page, '€130.00')).toBe(0);
    await page.close();
  });

  test.each(['pick', 'pickRows'] as const)('a bar is chosen by a press and by the keyboard: %s', async (scene) => {
    const { page, log } = await stage.open(scene);
    const button = page.getByRole('button', { name: 'Feb: 380' });
    await button.click();
    await expect.poll(log).toEqual(['Feb 1']);
    if (scene === 'pickRows') expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(38);
    await page.keyboard.press(scene === 'pick' ? 'ArrowRight' : 'ArrowDown');
    await expect.poll(() => focused(page)).toBe('Mar: 910');
    await page.keyboard.press('Enter');
    await expect.poll(log).toEqual(['Feb 1', 'Mar 2']);
    await page.close();
  });

  test.each(['ltr', 'rtl'] as const)('rows start at one line and grow in the reading direction: %s', async (dir) => {
    const { page } = await stage.open('oddRows', { dir });
    await itemsOf(page, 'Odd').first().waitFor();
    const [good, minus] = [await shapeOf(page, 'Good: 30'), await shapeOf(page, 'Minus: -20')];
    if (dir === 'ltr') expect(good.x).toBeCloseTo(minus.x + minus.width, 0);
    else expect(good.x + good.width).toBeCloseTo(minus.x, 0);
    expect(good.width / minus.width).toBeCloseTo(1.5, 1);
    expect(good.height).toBe(24);
    expect(await visible(page, 'No data')).toBe(1);
    await page.close();
  });

  test('the grid and the mark have their values, and the mark is said', async () => {
    const { page } = await stage.open('grid');
    await ready(page);
    for (const text of ['0', '500', '1,000']) expect(await visible(page, text), text).toBe(1);
    expect(await itemsOf(page, 'Grid').last().textContent()).toBe('Limit800');
    await page.close();
  });

  test('three sizes', async () => {
    const { page } = await stage.open('sizes', { height: 1200 });
    await ready(page);
    const heights = await page
      .getByRole('list')
      .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height));
    expect(heights).toEqual([160, 240, 360]);
    await page.close();
  });

  test.each(['long', 'longRows', 'days', 'gallery'] as const)(
    'nothing goes over the edge at 320 px: %s',
    async (scene) => {
      for (const dir of ['ltr', 'rtl'] as const) {
        const { page } = await stage.open(scene, { width: 320, height: 1800, dir });
        await ready(page);
        await settle(page);
        expect(await page.evaluate('document.documentElement.scrollWidth')).toBe(320);
        await page.close();
      }
    },
  );

  test('a cut name is shown with the value', async () => {
    const { page } = await stage.open('long', { width: 320 });
    await ready(page);
    await page.getByLabel(/^Donau/).hover();
    await expect.poll(() => visible(page, 'Donaudampfschifffahrtsgesellschaft 1,234,567')).toBe(1);
    await page.close();
  });

  test('many names are thinned out', async () => {
    const { page } = await stage.open('days');
    await ready(page);
    const shown = await visible(page, /^Day \d+$/);
    expect(shown).toBeGreaterThan(3);
    expect(shown).toBeLessThan(16);
    await page.close();
  });

  test('a bar grows to its new value, also below zero', async () => {
    const { page } = await stage.open('changing', { context: { reducedMotion: 'no-preference' } });
    await ready(page);
    const height = async (label: string) => (await shapeOf(page, label)).height;
    await expect.poll(() => height('One: 20')).toBeGreaterThan(15);
    const small = await height('One: 20');
    await page.getByRole('button', { name: 'More' }).click();
    await expect.poll(() => height('One: 80')).toBeGreaterThan(small * 3.5);
    await page.getByRole('button', { name: 'Below' }).click();
    await expect.poll(() => height('One: -50')).toBeGreaterThan(small * 1.8);
    const [bar, all] = [await shapeOf(page, 'One: -50'), (await page.getByLabel('One: -50').boundingBox())!];
    expect(bar.y - all.y).toBeGreaterThan(all.height * 0.4);
    await page.close();
  });

  test('Escape hides the value and leaves the dialog open', async () => {
    const { page, log } = await stage.open('dialog');
    await page.getByRole('button', { name: 'Open' }).click();
    await itemsOf(page, 'In a dialog').first().waitFor();
    await page.getByLabel('Good: 30').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => focused(page)).toBe('Zero: 0');
    await page.keyboard.press('Escape');
    await settle(page);
    expect(await log()).toEqual([]);
    await page.keyboard.press('Escape');
    await expect.poll(log).toEqual(['closed']);
    await page.close();
  });

  test.runIf(name === 'chromium')('forced colors keep the bars', async () => {
    const { page } = await stage.open('pick', { context: { forcedColors: 'active' } });
    await page.getByRole('button', { name: 'Feb: 380' }).click();
    await page.mouse.move(1, 1);
    await settle(page);
    const widths = await page
      .getByRole('list')
      .evaluate((list) =>
        [...list.querySelectorAll('*')]
          .map((el) => getComputedStyle(el).borderTopWidth)
          .filter((width) => width !== '0px'),
      );
    expect(widths.sort()).toEqual(['1px', '1px', '1px', '3px']);
    await page.close();
  });

  test.runIf(name === 'chromium')(
    'the words are readable in every theme',
    async () => {
      const low = await inThemes(async (theme, mode) => {
        const spots: unknown[] = [];
        const { page } = await stage.open('gallery', { theme, mode, height: 2200 });
        await ready(page);
        await itemsOf(page, 'Spending').nth(1).hover();
        await settle(page);
        for (const spot of await lowContrast(page)) spots.push([theme, mode, ...spot]);
        await page.close();
        return spots;
      });
      expect(low).toEqual([]);
    },
    120000,
  );
});

describe.runIf(BROWSERS.includes('chromium')).each(['ios', 'android'] as const)('on a device: %s', (os) => {
  const stage = useStage('chromium', SCENE, os);
  test('a press shows the value, and a large font leaves room for the bars', async () => {
    const { page } = await stage.open('plain', { fontScale: 2 });
    const item = page.getByLabel('May: €130.00');
    await item.waitFor();
    await item.click();
    await expect.poll(() => visible(page, '€130.00')).toBe(1);
    expect((await shapeOf(page, 'Mar: €910.00')).height).toBeGreaterThan(80);
    await page.close();
  });
});
