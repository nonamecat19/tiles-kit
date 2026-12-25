import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { BROWSERS, inThemes, lowContrast, settle, useStage } from './harness';

const SCENE = './parts.scene.tsx';
const boxOf = async (page: Page, id: string) => (await page.getByTestId(id).first().boundingBox())!;
const press = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click();
const focused = (page: Page) => page.evaluate('document.activeElement.textContent');
const describedBy = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((el) =>
    (el.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((one) => document.getElementById(one)?.textContent)
      .join('|'),
  );

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, SCENE);

  test('a divider has its label in the middle of two lines', async () => {
    const { page } = await stage.open('labels', { width: 320 });
    expect(await page.getByRole('separator').count()).toBe(0);
    const [all, words] = [await boxOf(page, 'divider'), (await page.getByText('or', { exact: true }).boundingBox())!];
    expect(words.x + words.width / 2).toBeCloseTo(all.x + all.width / 2, 0);
    const lines = await page
      .getByTestId('divider')
      .evaluate((el) => [...el.children].map((one) => one.getBoundingClientRect().width));
    expect(lines[0]).toBeCloseTo(lines.at(-1)!, 0);
    expect(lines[0]).toBeGreaterThan(80);
    expect(await page.evaluate('document.documentElement.scrollWidth')).toBe(320);
    await page.close();
  });

  test('a key is as wide as its word, and not narrower than high', async () => {
    const { page } = await stage.open('labels');
    const [ctrl, k] = [await boxOf(page, 'ctrl'), await boxOf(page, 'k')];
    expect(ctrl.width).toBeGreaterThan(k.width);
    expect(ctrl.height).toBeCloseTo(k.height, 0);
    expect(k.width).toBeGreaterThan(k.height * 0.85);
    await page.close();
  });

  test('a donut can show its name', async () => {
    const { page } = await stage.open('labels');
    expect(await page.getByText('Shares', { exact: true }).count()).toBe(1);
    expect(await page.getByRole('list', { name: 'Shares' }).count()).toBe(1);
    await page.close();
  });

  test('the label of a bar can be a node, and it still names the bar', async () => {
    const { page } = await stage.open('labels');
    expect(await page.getByRole('progressbar', { name: 'Left' }).getAttribute('aria-valuenow')).toBe('40');
    await page.close();
  });

  test('a file is chosen by the app and its name is shown', async () => {
    const { page, log } = await stage.open('files');
    const one = page.getByTestId('one');
    expect(await describedBy(page, 'one')).toBe('No file chosen|A picture or a document');
    expect(await page.getByRole('button', { name: 'Receipt' }).count()).toBe(1);
    await one.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => one.getAttribute('aria-busy')).toBe('true');
    await one.click();
    await page.evaluate('finish()');
    await expect.poll(() => one.textContent()).toContain('report.pdf');
    expect(await log()).toEqual(['pick false', 'report.pdf']);
    await press(page, 'Fail');
    await one.click();
    await expect.poll(log).toEqual(['pick false', 'report.pdf', 'pick false', 'No access']);
    expect(await one.textContent()).toContain('report.pdf');
    await page.close();
  });

  test('many files are counted and listed, and a format lists one too', async () => {
    const { page } = await stage.open('files');
    const many = page.getByTestId('many');
    expect((await boxOf(page, 'many')).height).toBeGreaterThanOrEqual(114);
    await many.click();
    await expect.poll(() => many.textContent()).toContain('2 files');
    expect(await page.getByRole('listitem').allTextContents()).toEqual([
      'report.pdf',
      'photo.jpg',
      'report.pdf, 1200 bytes',
    ]);
    expect(await describedBy(page, 'many')).toBe('2 files|report.pdfphoto.jpg');
    await page.close();
  });

  test('a wrong file input says why, and one turned off does nothing', async () => {
    const { page, log } = await stage.open('files', { width: 320 });
    expect(await describedBy(page, 'wrong')).toBe('No file chosen|Choose a file');
    const off = page.getByRole('button', { name: 'Off' });
    expect(await off.isDisabled()).toBe(true);
    expect(await off.textContent()).toBe('ОбратиНемає');
    await off.click({ force: true });
    expect(await log()).toEqual([]);
    expect(await page.evaluate('document.documentElement.scrollWidth')).toBe(320);
    await page.close();
  });

  test('options have groups', async () => {
    const { page, log } = await stage.open('selects', { width: 800 });
    await page.getByRole('combobox', { name: 'Food' }).click();
    const greens = page.getByRole('group', { name: 'Greens' });
    await greens.waitFor();
    expect(await greens.getByRole('option').allTextContents()).toEqual(['Kale', 'Leek']);
    await page.getByRole('option', { name: 'Pear' }).click();
    await expect.poll(log).toEqual(['pear']);
    await expect.poll(() => page.getByRole('listbox').count()).toBe(0);
    expect(await page.getByRole('combobox', { name: 'Food' }).textContent()).toBe('Pear');
    await page.close();
  });

  test.each([390, 800])('a line parts the options, and the keys pass over it: %s wide', async (width) => {
    const { page, log } = await stage.open('selects', { width });
    await page.getByRole('combobox', { name: 'Order' }).click();
    const list = page.getByRole('listbox');
    await expect.poll(() => focused(page)).toBe('Old first');
    const line = (await list.getByTestId('tk-separator').boundingBox())!;
    const [old, own] = [
      (await page.getByRole('option', { name: 'Old first' }).boundingBox())!,
      (await page.getByRole('option', { name: 'My order' }).boundingBox())!,
    ];
    expect([line.height, line.y - old.y - old.height, own.y - line.y]).toEqual([1, 6, 7]);
    expect(line.width).toBeGreaterThan(old.width * 0.8);
    expect(await list.getByRole('option').count()).toBe(3);
    await page.keyboard.press('ArrowDown');
    expect(await focused(page)).toBe('My order');
    await page.keyboard.press('Enter');
    await expect.poll(log).toEqual(['own']);
    expect(await page.getByRole('combobox', { name: 'Order' }).textContent()).toBe('My order');
    await page.close();
  });

  test('many options can be chosen, and the list stays open', async () => {
    const { page, log } = await stage.open('selects', { width: 800 });
    const basket = page.getByRole('combobox', { name: 'Basket' });
    expect(await basket.textContent()).toBe('Kale');
    await basket.click();
    const list = page.getByRole('listbox');
    await list.waitFor();
    expect(await list.getAttribute('aria-multiselectable')).toBe('true');
    await page.getByRole('option', { name: 'Apple' }).click();
    await page.getByRole('option', { name: 'Pear' }).click();
    await page.getByRole('option', { name: 'Kale' }).click();
    await expect.poll(log).toEqual(['apple,kale', 'apple,pear,kale', 'apple,pear']);
    expect(await page.getByRole('option', { selected: true }).allTextContents()).toEqual(['Apple', 'Pear']);
    await page.keyboard.press('Escape');
    await expect.poll(() => list.count()).toBe(0);
    expect(await basket.textContent()).toBe('Apple, Pear');
    await page.close();
  });

  test('the arrows on a button open its menu at the first or the last item', async () => {
    const { page } = await stage.open('selects', { width: 800 });
    const trigger = page.getByRole('button', { name: 'Menu' });
    for (const [key, text] of [
      ['ArrowDown', 'Open'],
      ['ArrowUp', 'By name'],
    ] as const) {
      await trigger.focus();
      await page.keyboard.press(key);
      await page.getByRole('menu').waitFor();
      await expect.poll(() => focused(page)).toBe(text);
      if (key === 'ArrowUp') {
        await page.getByRole('menuitem', { name: 'Open' }).hover();
        await expect.poll(() => focused(page)).toBe('Open');
      }
      await page.keyboard.press('Escape');
      await expect.poll(() => page.getByRole('menu').count()).toBe(0);
    }
    const from = (await trigger.boundingBox())!;
    await trigger.click();
    await settle(page);
    expect((await page.getByRole('menu').boundingBox())!.x).toBeGreaterThan(from.x + from.width);
    expect(await page.getByRole('group', { name: 'Sort' }).count()).toBe(1);
    await page.close();
  });

  test.runIf(name === 'chromium')(
    'the words are readable in every theme',
    async () => {
      const low = await inThemes(async (theme, mode) => {
        const spots: unknown[] = [];
        for (const scene of ['themed', 'cards']) {
          const { page } = await stage.open(scene, { theme, mode, width: 460, height: 2200 });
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
  const stage = useStage('chromium', SCENE, os);

  test('with a large font the parts stay on the screen', async () => {
    for (const scene of ['files', 'labels', 'selects']) {
      const { page } = await stage.open(scene, { width: 360, height: 1400, fontScale: 2 });
      expect(await page.evaluate('document.documentElement.scrollWidth'), scene).toBe(360);
      await page.close();
    }
  });

  test('a file input is named by its field', async () => {
    const { page } = await stage.open('files');
    await page.getByRole('button', { name: 'Photos' }).click();
    await expect.poll(() => page.getByTestId('many').textContent()).toContain('2 files');
    await page.close();
  });
});
