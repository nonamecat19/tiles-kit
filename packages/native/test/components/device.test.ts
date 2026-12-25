import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { BROWSERS, settle, useStage } from './harness';

const SCENE = './device.scene.tsx';
const boxOf = async (page: Page, id: string) => (await page.getByTestId(id).boundingBox())!;

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, SCENE);

  test('text pieces of a button are one line of text', async () => {
    const { page } = await stage.open('pieces');
    expect((await boxOf(page, 'joined')).width).toBeCloseTo((await boxOf(page, 'whole')).width, 0);
    expect((await boxOf(page, 'busy')).width).toBeCloseTo((await boxOf(page, 'still')).width, 0);
    await page.close();
  });

  test('no text is left outside of a text element, also in a fragment', async () => {
    const { page } = await stage.open('pieces');
    const bare = await page.evaluate(
      `[...document.querySelectorAll('#app *')].filter((e) => getComputedStyle(e).display === 'flex' && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).map((e) => e.textContent)`,
    );
    expect(bare).toEqual([]);
    expect(await page.getByTestId('fragment').textContent()).toBe('Fragment text');
    await page.close();
  });

  test('styled words stay in the line of text around them', async () => {
    const { page } = await stage.open('pieces');
    const strong = page.getByText('strong', { exact: true });
    expect(await strong.evaluate((el) => el.parentElement!.textContent)).toBe('Some strong words');
    await page.close();
  });

  test('buttons and badges of a card are not put into a text', async () => {
    const { page, log } = await stage.open('pieces');
    const inText = await page
      .getByTestId('card')
      .evaluate((card) =>
        [...card.querySelectorAll('*')]
          .filter((el) => getComputedStyle(el).display === 'inline' && el.querySelector('div'))
          .map((el) => el.textContent),
      );
    expect(inText).toEqual([]);
    await page.getByRole('button', { name: 'Second' }).click();
    expect(await log()).toEqual(['second']);
    expect(await page.getByText('Two days left').count()).toBe(1);
    await page.close();
  });
});

describe.runIf(BROWSERS.includes('chromium')).each(['ios', 'android'] as const)('on a device: %s', (os) => {
  const stage = useStage('chromium', SCENE, os);

  test('a slider is adjustable, and a star is named with its field', async () => {
    const { page } = await stage.open('spoken');
    expect(
      await page
        .getByTestId('slider')
        .locator('xpath=ancestor-or-self::*[@data-spoken]')
        .last()
        .getAttribute('data-spoken'),
    ).toBe('adjustable');
    expect(await page.getByRole('radio', { name: 'Score, 2 of 5' }).count()).toBe(1);
    await page.close();
  });

  test('what can be pressed has a role the system speaks', async () => {
    const { page } = await stage.open('spoken');
    const role = os === 'ios' ? 'button' : 'combobox';
    expect(await page.getByRole(role, { name: 'Fruit' }).count()).toBe(1);
    expect(await page.getByRole(os === 'ios' ? 'button' : 'tab', { name: 'Day' }).count()).toBe(1);
    await page.getByRole('button', { name: 'More' }).click();
    await settle(page);
    expect(await page.getByRole(os === 'ios' ? 'button' : 'menuitem', { name: 'Open' }).count()).toBe(1);
    await page.close();
  });

  test('a font weight is one the system knows', async () => {
    const { page } = await stage.open('spoken');
    const weight = (id: string) => page.getByTestId(id).evaluate((el) => getComputedStyle(el).fontWeight);
    expect(await weight('middle')).toBe('700');
    expect(await weight('heavy')).toBe('900');
    await page.close();
  });

  test('a ring and a stepper grow with the font size of the system', async () => {
    const { page } = await stage.open('sizes');
    const read = async () => [
      (await boxOf(page, 'ring')).width,
      (await page.getByRole('textbox').boundingBox())!.width,
    ];
    const [ring, line] = await read();
    await page.close();
    const big = await stage.open('sizes', { fontScale: 2 });
    expect((await boxOf(big.page, 'ring')).width).toBeCloseTo(ring! * 2, 0);
    expect((await big.page.getByRole('textbox').boundingBox())!.width).toBeCloseTo(line! * 2, 0);
    await big.page.close();
  });
});
