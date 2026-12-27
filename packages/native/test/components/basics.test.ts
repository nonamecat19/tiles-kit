import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { columnsOf, shareOf } from '../../src/components/layout/columns';
import { fitOf } from '../../src/components/text/fit';
import { BROWSERS, inThemes, lowContrast, settle, useStage } from './harness';

const boxes = (page: Page, id: string) =>
  page.getByTestId(id).evaluateAll((all) =>
    all.map((el) => {
      const { left, right, top, width, height } = el.getBoundingClientRect();
      return { left, right, top, width, height };
    }),
  );
const fontOf = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
const cut = (page: Page, id: string) => page.getByTestId(id).evaluate((el) => el.scrollWidth > el.clientWidth);
const to = async (page: Page, width: number) => {
  await page.getByRole('button', { name: String(width), exact: true }).click();
  await settle(page);
};

test('the guide shows the example that is checked here', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const guide = read('../../../../apps/docs/stories/guides/native-components.mdx');
  expect(guide).toContain(`\`\`\`tsx\n${read('./basics.example.tsx').replaceAll('@tiles-kit/', 'tiles-kit/')}\`\`\``);
});

test('columns come from the width, the least width and the most columns', () => {
  const gap = 10;
  expect(columnsOf({ min: 100, gap, width: 320 })).toBe(3);
  expect(columnsOf({ min: 100, gap, width: 319 })).toBe(2);
  expect(columnsOf({ min: 100, gap, width: 40 })).toBe(1);
  expect(columnsOf({ min: 100, columns: 2, gap, width: 900 })).toBe(2);
  expect(columnsOf({ min: 100, gap, width: null })).toBe(1);
  expect(columnsOf({ columns: 3, gap, width: null })).toBe(3);
  expect(columnsOf({ columns: 0, gap, width: 500 })).toBe(1);
  expect(columnsOf({ gap, width: 500 })).toBe(1);
  expect(columnsOf({ min: 0, gap: 0, width: 5 })).toBe(5);
});

test('shares never add up to more than the row', () => {
  for (let n = 1; n <= 40; n++) {
    const total = parseFloat(shareOf(n)) * n;
    expect(total).toBeLessThanOrEqual(100);
    expect(total).toBeGreaterThan(99.9);
  }
});

test('a text shrinks to its room, and not below the least scale', () => {
  expect(fitOf({ full: 20, minScale: 0.5, natural: null, room: 100 })).toEqual({ size: 20, fits: true });
  expect(fitOf({ full: 20, minScale: 0.5, natural: 100, room: 100 })).toEqual({ size: 20, fits: true });
  expect(fitOf({ full: 20, minScale: 0.5, natural: 125, room: 100 })).toEqual({ size: 15.5, fits: true });
  expect(fitOf({ full: 20, minScale: 0.5, natural: 400, room: 100 })).toEqual({ size: 10, fits: false });
  expect(fitOf({ full: 20, minScale: 3, natural: 400, room: 100 }).size).toBe(20);
});

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, './basics.scene.tsx');

  test('the example of the guide works', async () => {
    const { page } = await stage.open('example');
    expect(await page.getByRole('img', { name: 'Borscht in a clay bowl' }).count()).toBe(1);
    expect(await page.getByRole('group', { name: 'Kitchen light' }).getByRole('radio').count()).toBe(3);
    expect(await page.getByRole('combobox', { name: 'Label' }).count()).toBe(1);
    await page.close();
  });

  test('images have names, a ratio and a state', async () => {
    const { page } = await stage.open('images');
    const box = (await page.getByTestId('wide').boundingBox())!;
    expect(box.width / box.height).toBeCloseTo(4 / 3, 1);
    await expect.poll(() => page.locator('[aria-busy]').count()).toBe(0);
    await page.getByRole('img', { name: 'Pie: Image did not load', exact: true }).waitFor();
    for (const label of ['Borscht', 'Soup', 'Cake: Немає фото', 'No photo yet', 'Round', 'Own'])
      expect(await page.getByRole('img', { name: label, exact: true }).count(), label).toBe(1);
    expect(await page.getByTestId('letter').textContent()).toBe('C');
    expect(await page.getByTestId('mine').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
    for (const id of ['decorative', 'quiet'])
      expect(await page.getByTestId(id).getAttribute('aria-hidden'), id).toBe('true');
    expect(await page.getByRole('img').count()).toBe(7);
    await page.close();
  });

  test('a new source starts again: failed, loading, shown', async () => {
    const { page } = await stage.open('swap');
    await page.getByRole('img', { name: /did not load/ }).waitFor();
    await page.route('https://photos.test/**', () => {});
    await page.getByRole('button', { name: 'Slow' }).click();
    await settle(page);
    const photo = page.getByTestId('photo');
    expect(await photo.getAttribute('aria-busy')).toBe('true');
    expect(await photo.getAttribute('aria-label')).toBe('Photo');
    await page.getByRole('button', { name: 'Good' }).click();
    await expect.poll(() => photo.getAttribute('aria-busy')).toBeNull();
    expect(await photo.getAttribute('aria-label')).toBe('Photo');
    await page.close();
  });

  test('a line shrinks to its box and comes back', async () => {
    const { page } = await stage.open('fits');
    expect(await fontOf(page, 'fit')).toBe(24);
    expect(await fontOf(page, 'end')).toBe(await fontOf(page, 'row'));
    await to(page, 150);
    const small = await fontOf(page, 'fit');
    expect(small).toBeLessThan(24);
    expect(small).toBeGreaterThanOrEqual(12);
    for (const id of ['loose', 'row']) expect(await cut(page, id), id).toBe(false);
    const [loose] = await boxes(page, 'loose');
    expect(loose!.width).toBeGreaterThan(120);
    expect(loose!.width).toBeLessThanOrEqual(150);
    await to(page, 60);
    expect(await fontOf(page, 'fit')).toBe(12);
    expect(await cut(page, 'fit')).toBe(true);
    expect(await fontOf(page, 'wrap')).toBeCloseTo(16.8, 1);
    expect(await cut(page, 'wrap')).toBe(false);
    const [wrapped, line] = [(await boxes(page, 'wrap'))[0]!, (await boxes(page, 'fit'))[0]!];
    expect(wrapped.height).toBeGreaterThan(line.height * 2);
    await to(page, 300);
    expect(await fontOf(page, 'fit')).toBe(24);
    expect(await page.getByRole('heading', { name: 'Short 7', exact: true }).count()).toBe(1);
    await page.close();
  });

  test('the size of a text settles at once', async () => {
    const { page } = await stage.open('fits');
    await page.evaluate(`window.seen = []; new MutationObserver((all) => new Set(all.map(({ target }) => target)).forEach((target) => target.dataset.testid &&
      window.seen.push(target.dataset.testid))).observe(document.querySelector('#app'), { attributes: true, attributeFilter: ['style'], subtree: true })`);
    await to(page, 150);
    await settle(page);
    const seen = (await page.evaluate('window.seen')) as string[];
    for (const id of ['fit', 'wrap', 'loose', 'row']) expect(seen.filter((one) => one === id).length, id).toBe(1);
    await page.close();
  });

  test('a late font is measured again', async () => {
    const { page } = await stage.open('fits');
    await page.addStyleTag({ content: '#app * { font-family: monospace !important; font-stretch: expanded }' });
    await expect.poll(() => fontOf(page, 'fit')).toBeLessThan(24);
    expect(await cut(page, 'fit')).toBe(false);
    await page.close();
  });

  test.each(['ltr', 'rtl'] as const)('cells are equal and stay in the grid: %s', async (dir) => {
    const { page } = await stage.open('grids', { dir });
    for (const [width, columns] of [
      [300, 3],
      [150, 1],
      [60, 1],
    ] as const) {
      await to(page, width);
      const [grid] = await boxes(page, 'auto');
      const cells = await boxes(page, 'auto-cell');
      const first = cells.filter((cell) => Math.abs(cell.top - cells[0]!.top) < 1);
      expect(first.length).toBe(columns);
      expect(Math.max(...cells.map((c) => c.width)) - Math.min(...cells.map((c) => c.width))).toBeLessThan(0.1);
      for (const cell of cells) {
        expect(cell.left).toBeGreaterThan(grid!.left - 0.1);
        expect(cell.right).toBeLessThan(grid!.right + 0.1);
      }
      const start = (cell: { left: number; right: number }) =>
        dir === 'ltr' ? cell.left - grid!.left : grid!.right - cell.right;
      expect(start(cells[0]!)).toBeCloseTo(0, 0);
      if (columns > 1) expect(start(cells[1]!) - start(cells[0]!) - cells[0]!.width).toBeCloseTo(10, 0);
      expect(first.every((cell) => Math.abs(cell.height - first[0]!.height) < 0.1)).toBe(true);
    }
    const three = await boxes(page, 'three');
    expect(three.filter((cell) => Math.abs(cell.top - three[0]!.top) < 1).length).toBe(3);
    await page.close();
  });

  test('a grid settles, and new columns keep what is typed', async () => {
    const { page, log } = await stage.open('grids');
    await page.getByRole('textbox', { name: 'Kept' }).fill('milk');
    await to(page, 150);
    await settle(page);
    const before = (await log()).length;
    await settle(page);
    expect((await log()).length).toBe(before);
    await page.setViewportSize({ width: 90, height: 800 });
    await settle(page);
    expect(await page.getByRole('textbox', { name: 'Kept' }).inputValue()).toBe('milk');
    await page.close();
  });

  test.runIf(name === 'chromium')(
    'texts and fallbacks are readable in every theme',
    async () => {
      const low = await inThemes(async (theme, mode) => {
        const spots: unknown[] = [];
        for (const scene of ['images', 'fits', 'grids']) {
          const { page } = await stage.open(scene, { theme, mode, height: 1000 });
          for (const spot of await lowContrast(page)) spots.push([theme, mode, scene, ...spot]);
          await page.close();
        }
        return spots;
      });
      expect(low).toEqual([]);
    },
    180000,
  );
});

describe.runIf(BROWSERS.includes('chromium')).each(['ios', 'android'] as const)('on a device: %s', (os) => {
  const stage = useStage('chromium', './basics.scene.tsx', os);

  test('a larger system font grows the text until its box ends', async () => {
    const { page } = await stage.open('fits', { fontScale: 2 });
    expect(await fontOf(page, 'end')).toBe(2 * (await fontOf((await stage.open('fits')).page, 'end')));
    const size = await fontOf(page, 'fit');
    expect(size).toBeGreaterThanOrEqual(24);
    expect(size).toBeLessThan(48);
    expect(await cut(page, 'fit')).toBe(false);
    await page.close();
  });

  test('a larger system font makes fewer columns', async () => {
    const { page } = await stage.open('grids', { fontScale: 2 });
    const cells = await boxes(page, 'auto-cell');
    expect(cells.filter((cell) => Math.abs(cell.top - cells[0]!.top) < 1).length).toBe(1);
    await page.close();
  });
});
