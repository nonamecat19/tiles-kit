import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { presets } from '@tiles-kit/themes';
import { themeValues } from '../../src/components/theme/skin';
import { BROWSERS, settle, useStage } from './harness';

const css = (color: string) => color.replace(/^rgba(.*), 1\)$/, 'rgb$1)');
const bare = (page: Page) =>
  page.evaluate(
    `[...document.querySelectorAll('body *:not(script)')]
      .filter((e) => getComputedStyle(e).display === 'flex' && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()))
      .map((e) => e.textContent)`,
  );
const inkOf = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).evaluate((el) => getComputedStyle(el).color);
const groundOf = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((el) => {
    const shape = el.firstElementChild!;
    return [getComputedStyle(shape).backgroundColor, shape.querySelectorAll('radialGradient').length];
  });

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, './slots.scene.tsx');

  test('a string in any slot is a text of the theme', async () => {
    const { page, problems } = await stage.open('strings', { width: 700, height: 1600 });
    expect(await bare(page)).toEqual([]);
    const { tones, page: ground } = themeValues(presets.masonry, 'light');
    for (const tone of ['a', 'b', 'c', 'd'] as const)
      expect(await inkOf(page, `Body ${tone}`)).toBe(css(tones[tone].ink));
    expect(await inkOf(page, 'Plain body')).toBe(css(ground.ink));
    for (const slot of ['Card', 'Row', 'Empty', 'Notice', 'Header'])
      expect(await page.getByText(`${slot} action`, { exact: true }).count(), slot).toBe(slot === 'Card' ? 4 : 1);
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('menuitem').waitFor();
    expect(await bare(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect.poll(() => page.getByRole('menuitem').count()).toBe(0);
    await page.getByRole('combobox').click();
    await page.getByRole('option').waitFor();
    expect(await bare(page)).toEqual([]);
    expect(problems).toEqual([]);
    await page.close();
  });

  test.each(['light', 'dark'] as const)('a quiet look keeps the ink around it, also with a tone: %s', async (mode) => {
    const { page } = await stage.open('tones', { mode });
    const ink = css(themeValues(presets.masonry, mode).page.ink);
    for (const what of ['Button', 'Badge'])
      for (const look of ['soft', 'line', 'plain'])
        expect(await inkOf(page, `${what} ${look}`), `${what} ${look}`).toBe(ink);
    await page.close();
  });

  test('small toned parts are filled with the plain color of the tone', async () => {
    const { page } = await stage.open('tones', { theme: 'tickets' });
    for (const part of ['badge', 'chip', 'avatar']) {
      expect(await groundOf(page, `${part}-a`), part).toEqual(['rgb(35, 52, 90)', 0]);
      expect(await groundOf(page, `${part}-b`), part).toEqual(['rgb(253, 227, 231)', 0]);
      expect((await groundOf(page, `${part}-c`))[1], part).toBeGreaterThan(0);
    }
    await page.close();
  });

  test('the knob of a switch has the color of the theme', async () => {
    for (const [mode, color] of [
      ['light', 'rgb(14, 14, 14)'],
      ['dark', 'rgb(255, 255, 255)'],
    ] as const) {
      const { page } = await stage.open('switches', { theme: 'silence', mode });
      for (const id of ['on', 'off']) {
        const fills = await page
          .getByTestId(id)
          .evaluate((el) => [...el.querySelectorAll('*')].map((one) => getComputedStyle(one).backgroundColor));
        expect(fills, `${mode} ${id}`).toContain(color);
      }
      await page.close();
    }
  });

  test('a dialog that is open from its first render is shown in strict mode', async () => {
    const late = await stage.open('opened');
    await late.page.getByRole('button', { name: 'Go' }).click();
    await late.page.getByRole('dialog', { name: 'Late' }).waitFor({ timeout: 5000 });
    await late.page.keyboard.press('Escape');
    await expect.poll(() => late.page.getByRole('dialog').count()).toBe(0);
    await late.page.close();
    const { page } = await stage.open('first');
    await page.getByRole('dialog', { name: 'First' }).waitFor({ timeout: 5000 });
    await page.close();
  });

  test.each(['ltr', 'rtl'] as const)('the sides follow the direction of the page: %s', async (dir) => {
    const { page } = await stage.open('sides', { dir });
    const [start, end] = dir === 'ltr' ? ['left', 'right'] : ['right', 'left'];
    const widths = (id: string, path: string) =>
      page.getByTestId(id).evaluate((el, at) => {
        const { borderLeftWidth, borderRightWidth } = getComputedStyle(at ? el.querySelector(at)! : el);
        return { left: borderLeftWidth, right: borderRightWidth };
      }, path);
    expect(await widths('end', '')).toEqual({ [start!]: '0px', [end!]: '3px' });
    expect(await widths('row', ':scope > div')).toEqual({ [start!]: '4px', [end!]: '0px' });
    expect(await widths('bar', ':scope > div:nth-child(2)')).toEqual({ [start!]: '0px', [end!]: '2px' });
    await page.getByRole('button', { name: 'Notify' }).click();
    await settle(page);
    const toast = (await page.getByRole('group').boundingBox())!;
    const mark = (await page.getByRole('group').getByRole('img', { name: 'Done' }).boundingBox())!;
    const gap = dir === 'ltr' ? mark.x - toast.x : toast.x + toast.width - mark.x - mark.width;
    expect(gap).toBeCloseTo(16, 0);
    await page.close();
  });
});
