import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { BROWSERS, PRESETS, lowContrast, settle, useStage } from './harness';

const styleOf = (page: Page, id: string, name: string) =>
  page.getByTestId(id).evaluate((el, key) => getComputedStyle(el).getPropertyValue(key), name);

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, './base.scene.tsx');

  test('buttons and cards press, busy and disabled ones do not', async () => {
    const { page, log } = await stage.open('behavior');
    for (const label of ['Save', 'Add', 'Open account'])
      await page.getByRole('button', { name: label, exact: true }).click();
    await page.getByRole('button', { name: 'Busy' }).click({ force: true });
    await page.getByRole('button', { name: 'Disabled' }).click({ force: true });
    expect(await log()).toEqual(['save', 'add', 'card']);
    await page.close();
  });

  test('the states are spoken', async () => {
    const { page } = await stage.open('behavior');
    const toggle = page.getByRole('button', { name: 'Toggle' });
    expect(await toggle.getAttribute('aria-pressed')).toBe('false');
    await toggle.click();
    expect(await toggle.getAttribute('aria-pressed')).toBe('true');
    expect(await page.getByRole('checkbox', { name: 'Agree', checked: true }).count()).toBe(1);
    expect(await page.getByRole('button', { name: 'Busy' }).getAttribute('aria-busy')).toBe('true');
    expect(await page.getByRole('button', { name: 'Disabled', disabled: true }).count()).toBe(1);
    expect(await page.getByRole('heading', { level: 3 }).count()).toBe(1);
    expect(await page.getByRole('img', { name: 'Star' }).count()).toBe(1);
    expect(await page.getByRole('separator').count()).toBe(1);
    await page.close();
  });

  test('keys press, and the ring is only for the keyboard', async () => {
    const { page, log } = await stage.open('behavior');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    const save = page.getByRole('button', { name: 'Save' });
    const outline = () => save.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(await outline()).toBe('solid');
    await page.getByTestId('check').focus();
    await page.keyboard.press('Space');
    expect(await log()).toEqual(['save', 'save', 'check']);
    await save.click();
    expect(await outline()).toBe('none');
    await page.close();
  });

  test('a press moves the button as far as the theme says', async () => {
    const { page } = await stage.open('behavior', { theme: 'keys' });
    const card = (await page.getByTestId('card').boundingBox())!;
    await page.mouse.move(card.x + 30, card.y + 30);
    await page.mouse.down();
    await page.waitForTimeout(100);
    expect((await page.getByTestId('card').boundingBox())!.y - card.y).toBeCloseTo(6, 0);
    await page.mouse.up();
    await settle(page);
    expect((await page.getByTestId('card').boundingBox())!.y).toBeCloseTo(card.y, 0);
    await page.close();
  });

  test('themes nest, tones pass down, and system follows the device', async () => {
    const { page } = await stage.open('nesting', { bare: true, context: { colorScheme: 'dark' } });
    const read = async (id: string) => (await page.getByTestId(id).textContent())!.split('|');
    expect((await read('root')).slice(0, 3)).toEqual(['keys', 'dark', '-']);
    expect((await read('card')).slice(0, 4)).toEqual(['keys', 'dark', 'a', 'rgba(27, 36, 34, 1)']);
    expect((await read('scope')).slice(2, 4)).toEqual(['b', 'rgba(43, 10, 0, 1)']);
    expect(await read('inner')).toEqual(['silence', 'dark', '-', 'rgba(255, 255, 255, 1)', '8']);
    await page.emulateMedia({ colorScheme: 'light' });
    await settle(page);
    expect((await read('root')).slice(0, 2)).toEqual(['keys', 'light']);
    expect((await read('inner')).slice(0, 2)).toEqual(['silence', 'dark']);
    await page.close();
  });

  test.each(['ltr', 'rtl'] as const)('long text wraps and nothing leaves a narrow screen: %s', async (dir) => {
    const { page } = await stage.open('long', { width: 320, dir });
    const out = await page.evaluate(
      `[...document.querySelectorAll('#app *')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < -1 || b.right > innerWidth + 1; }).map((e) => e.outerHTML.slice(0, 90))`,
    );
    expect(out).toEqual([]);
    expect((await page.getByTestId('long').boundingBox())!.height).toBeGreaterThan(60);
    const [text, icon] = await Promise.all([
      page.getByRole('button').nth(1).boundingBox(),
      page.getByRole('button', { name: 'Add' }).boundingBox(),
    ]);
    expect(text!.x < icon!.x).toBe(dir === 'ltr');
    expect(icon!.width).toBe(44);
    await page.close();
  });

  test('a card names its parts: a heading when still, plain text when pressable', async () => {
    const { page } = await stage.open('gallery');
    expect(await page.getByRole('heading', { name: 'Soft card', level: 3 }).count()).toBe(1);
    expect(await page.getByRole('heading', { name: 'Line card' }).count()).toBe(0);
    const line = page.getByRole('button', { name: /^Line card/ });
    expect(await line.getAttribute('aria-current')).toBe('true');
    await page.close();
  });

  test('reduced motion is respected: a press jumps', async () => {
    const { page } = await stage.open('behavior', { theme: 'keys', context: { reducedMotion: 'reduce' } });
    await page.getByTestId('card').hover();
    await page.mouse.down();
    await settle(page);
    expect(await styleOf(page, 'card', 'transform')).toBe('matrix(1, 0, 0, 1, 0, 6)');
    await page.mouse.up();
    await page.close();
  });

  test.runIf(name === 'chromium')('a small button can be touched 4 px outside', async () => {
    const { page, log } = await stage.open('behavior', { context: { hasTouch: true, isMobile: true } });
    const box = (await page.getByTestId('small').boundingBox())!;
    expect(box.height).toBe(36);
    await page.touchscreen.tap(box.x + 18, box.y - 3);
    await settle(page);
    expect(await log()).toEqual(['add']);
    await page.close();
  });

  test.runIf(name === 'chromium')('forced colors draw borders and no paint of the theme', async () => {
    const { page } = await stage.open('gallery', { theme: 'pearl', context: { forcedColors: 'active' } });
    const seen = (await page.evaluate(`({
      paths: [...document.querySelectorAll('svg path')].filter((p) => p.getAttribute('d') !== 'M12 5v14M5 12h14').length,
      borders: [...document.querySelectorAll('[role=button]')].map((b) => getComputedStyle(b.firstElementChild).borderTopWidth),
    })`)) as { paths: number; borders: string[] };
    expect(seen.paths).toBe(0);
    expect(seen.borders.filter((width) => width === '1px').length).toBeGreaterThan(10);
    await page.close();
  });

  test.runIf(name === 'chromium')(
    'text is readable in every theme',
    async () => {
      const low: unknown[] = [];
      for (const [theme, mode] of PRESETS) {
        const { page } = await stage.open('gallery', { theme, mode, width: 760, height: 1300 });
        for (const spot of await lowContrast(page)) low.push([theme, mode, ...spot]);
        await page.close();
      }
      expect(low).toEqual([]);
    },
    90000,
  );
});
