import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { BROWSERS, inThemes, lowContrast, useStage } from './harness';

const SCENE = './parts.scene.tsx';
const boxOf = async (page: Page, id: string) => (await page.getByTestId(id).first().boundingBox())!;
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
    for (const scene of ['labels']) {
      const { page } = await stage.open(scene, { width: 360, height: 1400, fontScale: 2 });
      expect(await page.evaluate('document.documentElement.scrollWidth'), scene).toBe(360);
      await page.close();
    }
  });
});
