import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { useStage } from './harness';
import { fingerOf } from './touch';

const box = async (page: Page, id: string) => (await page.getByTestId(`tile-${id}`).boundingBox())!;
const act = (page: Page, id: string, name: string) =>
  page.evaluate(`act(${JSON.stringify(id)}, ${JSON.stringify(name)})`);

describe.each(['ios', 'android'] as const)('the wall on a device: %s', (os) => {
  const stage = useStage('chromium', './wall.device.scene.tsx', os);

  test('tiles are placed and drawn through native props', async () => {
    const { page } = await stage.open('board');
    await expect.poll(async () => (await box(page, 'clock')).width).toBeCloseTo(282, 0);
    const [clock, alarm] = [await box(page, 'clock'), await box(page, 'alarm')];
    expect(alarm.x + alarm.width).toBeCloseTo(clock.x + clock.width, 0);
    expect(alarm.y + alarm.height).toBeCloseTo(clock.y + clock.height, 0);
    const path = page.getByTestId('tile-clock').locator('path').first();
    expect(await path.getAttribute('d')).toMatch(/^M.+Z$/);
    await page.close();
  });

  test('accessibility actions move and resize a tile, and the result is announced', async () => {
    const { page, log } = await stage.open('board');
    await expect.poll(async () => (await box(page, 'clock')).width).toBeGreaterThan(200);
    await act(page, 'map', 'earlier');
    await expect.poll(log).toEqual(['map: position 3 of 6']);
    await act(page, 'map', 'later');
    await act(page, 'map', 'wider');
    await act(page, 'map', 'shorter');
    await act(page, 'map', 'narrower');
    await act(page, 'map', 'taller');
    expect((await log()).slice(1)).toEqual([
      'map: position 4 of 6',
      'map: 3 by 2 cells',
      'map: 3 by 1 cells',
      'map: 2 by 1 cells',
      'map: 2 by 2 cells',
    ]);
    await page.close();
  });

  test.each(['scrolled', 'opened'])('a drag stops the scrolling around the wall: %s', async (scene) => {
    const { page } = await stage.open(scene, { context: { hasTouch: true } });
    await expect.poll(async () => (await box(page, 'clock')).width).toBeGreaterThan(200);
    const locks = () => page.evaluate('globalThis.locks ?? []');
    const { x, y, width, height } = await box(page, 'map');
    const at = [x + width / 2, y + height / 2] as const;
    const finger = await fingerOf(page);
    await finger.down(at);
    expect(await locks()).toEqual([]);
    await expect.poll(locks).toEqual([false]);
    await finger.move([at[0] - 20, at[1] + 20]);
    await finger.up();
    await expect.poll(locks).toEqual([false, true]);
    await page.close();
  });

  test('a tile leans to the finger, also over what is inside it', async () => {
    const seen: string[] = [];
    for (const scene of ['bare', 'filled']) {
      const { page } = await stage.open(scene, { context: { hasTouch: true, reducedMotion: 'no-preference' } });
      await expect.poll(async () => (await box(page, 'lean')).width).toBeGreaterThan(200);
      const { x, y, width } = await box(page, 'lean');
      const at = [x + width - 40, y + 45] as const;
      if (scene === 'filled')
        expect(await page.evaluate(([a, b]) => document.elementFromPoint(a!, b!)!.textContent, [...at])).toBe('Text');
      const finger = await fingerOf(page);
      await finger.down(at);
      const turn = async () =>
        /rotateX.*/.exec(await page.getByTestId('tile-lean').evaluate((el) => el.style.transform))?.[0] ?? '';
      let now = '';
      await expect
        .poll(
          async () => {
            const last = now;
            now = await turn();
            return now !== '' && now === last;
          },
          { interval: 200, timeout: 10000 },
        )
        .toBe(true);
      seen.push(now);
      await finger.up();
      await page.close();
    }
    expect(seen[1]).toBe(seen[0]);
  });

  test('the back button closes an opened tile', async () => {
    const { page, log } = await stage.open('board');
    await expect.poll(async () => (await box(page, 'clock')).width).toBeGreaterThan(200);
    await page.evaluate(`stage.open('map')`);
    await expect.poll(() => page.evaluate('typeof back')).toBe('function');
    expect(await page.evaluate('back()')).toBe(true);
    expect(await page.evaluate('stage.opened')).toBe(null);
    await expect.poll(() => page.evaluate('typeof back')).toBe('undefined');
    expect(await log()).toEqual(['map: expanded', 'map: collapsed']);
    await page.close();
  });
});
