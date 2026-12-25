import { describe, expect, test } from 'vitest';
import { BROWSERS, inThemes, lowContrast, settle, useStage } from './harness';

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, './donut.scene.tsx');

  test('the legend names every item and wrong values take no arc', async () => {
    const { page } = await stage.open('odd');
    const items = page.getByRole('list', { name: 'Odd' }).getByRole('listitem');
    expect((await items.allTextContents()).map((text) => text.replace(/\s/g, ' '))).toEqual([
      'Good30,00 €75 %',
      'Zero0,00 €0 %',
      'Minus-10,00 €',
      'UnknownNo data',
      'NaNNo data',
      'Rest10,00 €25 %',
    ]);
    expect(await page.locator('svg pattern').count()).toBeGreaterThan(0);
    await page.close();
  });

  test('one item is a whole ring, an empty total says so', async () => {
    const one = await stage.open('one');
    expect((await one.page.locator('svg path').first().getAttribute('d'))!.match(/M/g)).toHaveLength(2);
    await one.page.close();
    const zero = await stage.open('zero');
    expect(await zero.page.getByText('Nothing yet').count()).toBe(1);
    expect(await zero.page.locator('svg circle').count()).toBe(1);
    await zero.page.close();
    const none = await stage.open('none');
    expect(await none.page.getByRole('img', { name: 'Nothing. No data' }).count()).toBe(1);
    expect(await none.page.getByRole('list').count()).toBe(0);
    await none.page.close();
  });

  test('without a legend every part says and shows its value', async () => {
    const { page } = await stage.open('alone');
    const picture = page.getByRole('group', { name: 'Alone. 1 320 EUR' });
    expect(await picture.getByRole('button').count()).toBe(2);
    const box = (await picture.boundingBox())!;
    const tip = page.getByText('420 · 32%');
    await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.35);
    await settle(page);
    expect(await tip.isVisible()).toBe(true);
    await page.mouse.move(2, 2);
    await settle(page);
    expect(await tip.count()).toBe(0);
    await page.keyboard.press('Tab');
    await settle(page);
    expect(await tip.isVisible()).toBe(true);
    await page.keyboard.press('Escape');
    await settle(page);
    expect(await tip.count()).toBe(0);
    await page.close();
    const loose = await stage.open('loose');
    const name = 'Loose. Zero: 0, 0%. Minus: -10. Unknown: No data. NaN: No data';
    expect(await loose.page.getByRole('group', { name }).getByRole('button').count()).toBe(2);
    await loose.page.close();
  });

  test.each(['ltr', 'rtl'] as const)(
    'one tab stop, the arrows walk, and the first part starts at the top: %s',
    async (dir) => {
      const { page } = await stage.open('pick', { dir });
      const focused = () => page.evaluate('document.activeElement?.getAttribute("aria-label")');
      await page.keyboard.press('Tab');
      expect(await focused()).toBe('Groceries: 420, 29%');
      await page.keyboard.press(dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft');
      await settle(page);
      expect(await focused()).toBe('Rent: 900, 62%');
      await page.keyboard.press('End');
      await settle(page);
      expect(await focused()).toBe('Transport: 130, 9%');
      await page.keyboard.press('Tab');
      expect(await page.locator('#app :focus').count()).toBe(0);
      const [arc, disc] = await Promise.all([
        page.locator('[data-slice="0"]').boundingBox(),
        page.locator('svg').first().boundingBox(),
      ]);
      expect(arc!.x).toBeGreaterThan(disc!.x + disc!.width / 2 - 1);
      await page.close();
    },
  );

  test('a row and an arc select once', async () => {
    const { page, log } = await stage.open('pick');
    const rent = page.getByRole('button', { name: 'Rent: 900, 62%' });
    expect(await rent.getAttribute('aria-pressed')).toBe('false');
    expect((await rent.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await rent.click();
    expect(await rent.getAttribute('aria-pressed')).toBe('true');
    const box = (await page.locator('[data-slice="0"]').boundingBox())!;
    await page.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.5);
    expect(await log()).toEqual(['Rent 1', 'Groceries 0']);
    await page.close();
  });

  test('the arcs are buttons for the keyboard when there is no legend', async () => {
    const { page, log } = await stage.open('spots');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await settle(page);
    await page.keyboard.press('Enter');
    await settle(page);
    expect(await page.getByRole('button', { name: 'Rent: 900, 62%', pressed: true }).count()).toBe(1);
    expect(await page.getByText('900 · 62%').isVisible()).toBe(true);
    expect(await log()).toEqual(['Rent 1']);
    await page.close();
  });

  test('long names wrap at 320 px', async () => {
    const { page } = await stage.open('long', { width: 320 });
    expect(await page.evaluate('document.documentElement.scrollWidth')).toBe(320);
    await page.close();
  });

  test.runIf(name === 'chromium')('forced colors keep the arcs apart', async () => {
    const { page } = await stage.open('gallery', { context: { forcedColors: 'active' } });
    expect(await page.locator('svg pattern rect').first().getAttribute('fill')).toBe('CanvasText');
    await page.close();
  });

  test.runIf(name === 'chromium')(
    'the words are readable in every theme',
    async () => {
      const low = await inThemes(async (theme, mode) => {
        const spots: unknown[] = [];
        const { page } = await stage.open('gallery', { theme, mode, height: 1200 });
        for (const spot of await lowContrast(page)) spots.push([theme, mode, ...spot]);
        await page.close();
        return spots;
      });
      expect(low).toEqual([]);
    },
    90000,
  );
});

describe.runIf(BROWSERS.includes('chromium')).each(['ios', 'android'] as const)('on a device: %s', (os) => {
  const stage = useStage('chromium', './donut.scene.tsx', os);

  test.each([420, 320])('the ring grows with the font size of the system, and its value fits: %i px', async (width) => {
    const { page } = await stage.open('money', { width, fontScale: 2 });
    const ring = (await page.getByTestId('money').locator('svg').first().boundingBox())!.width;
    expect(ring).toBe(width - 40);
    const value = await page.getByText('1 284 UAH').evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect().width;
    });
    expect(value * 2).toBeLessThanOrEqual(ring * 0.52);
    expect(value * 2).toBeGreaterThan(ring * 0.3);
    await page.close();
  });
});
