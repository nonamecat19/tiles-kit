import { describe, expect, test } from 'vitest';
import type { Page } from 'playwright-core';
import { HUES, follow, inkOn, readHex, toHex, toHsv } from '../../src/components/pickers/colors';
import { BROWSERS, inThemes, lowContrast, settle, useStage } from './harness';

const press = async (page: Page, ...keys: string[]) => {
  for (const key of keys) {
    await page.keyboard.press(key);
    await settle(page);
  }
};
const focused = (page: Page) =>
  page.evaluate('document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent');

describe('color maths', () => {
  const steps = [0, 1, 51, 127, 128, 200, 254, 255];
  const hex = (...parts: number[]) =>
    `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
  const all = steps.flatMap((r) => steps.flatMap((g) => steps.map((b) => hex(r, g, b))));
  const light = (color: string) =>
    [0.2126, 0.7152, 0.0722].reduce((sum, share, i) => {
      const v = parseInt(color.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
      return sum + share * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    }, 0);

  test('a code is read with or without #, short or long', () => {
    expect(readHex(' 8a2be2 ')).toBe('#8A2BE2');
    expect(readHex('#abc')).toBe('#AABBCC');
    for (const wrong of ['', '#', '#12', '#12345', '#GGGGGG', '#12345678', 'red', null, undefined])
      expect(readHex(wrong)).toBeNull();
  });

  test('every color comes back from hue, saturation and brightness', () => {
    for (const color of all) expect(toHex(toHsv(color))).toBe(color);
  });

  test('known colors', () => {
    expect(toHsv('#00FF00')).toEqual({ h: 120, s: 100, v: 100 });
    expect(toHsv('#FFFFFF')).toEqual({ h: 0, s: 0, v: 100 });
    expect(toHsv('#000000')).toEqual({ h: 0, s: 0, v: 0 });
    expect(Math.round(toHsv('#8A2BE2').h)).toBe(271);
    expect(HUES).toEqual(['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000']);
    expect(toHex({ h: -120, s: 200, v: 100 })).toBe('#0000FF');
  });

  test('gray keeps the hue, black keeps the hue and the saturation', () => {
    const before = { h: 200, s: 40, v: 90 };
    expect(follow('#808080', before)).toMatchObject({ h: 200, s: 0 });
    expect(follow('#000000', before)).toEqual({ h: 200, s: 40, v: 0 });
    expect(follow('', before)).toBe(before);
    expect(follow(toHex(before), before)).toBe(before);
    expect(follow('#00FF00', before)).toEqual({ h: 120, s: 100, v: 100 });
  });

  test('the check is readable on every color', () => {
    for (const color of all) {
      const [a, b] = [light(color), light(inkOn(color))];
      expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), color).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, './colors.scene.tsx');

  test('the field names the picker, and each color has a name', async () => {
    const { page } = await stage.open('picker');
    const picker = page.getByRole('group', { name: 'Light' });
    expect(await picker.getAttribute('data-testid')).toBe('picker');
    const hint = await picker.getAttribute('aria-describedby');
    expect(await page.evaluate((id) => document.getElementById(id!)?.textContent, hint)).toBe('Color of the lamp');
    const colors = picker.getByRole('radiogroup', { name: 'Colors' });
    expect(
      await colors.getByRole('radio').evaluateAll((all) => all.map((el) => el.getAttribute('aria-label'))),
    ).toEqual(['No color', 'White', 'Yellow', 'Blue', 'Black']);
    expect(await colors.getByRole('radio', { name: 'Blue' }).isChecked()).toBe(true);
    expect(await picker.getByRole('slider').count()).toBe(3);
    expect(await picker.getByRole('textbox', { name: 'Hex code' }).inputValue()).toBe('#1E90FF');
    const box = (await colors.getByRole('radio', { name: 'Blue' }).boundingBox())!;
    expect([box.width, box.height].map(Math.round)).toEqual([44, 44]);
    await page.close();
  });

  test('the colors are one stop of Tab, and the arrows choose', async () => {
    const { page, log } = await stage.open('picker');
    await press(page, 'Tab');
    expect(await focused(page)).toBe('Blue');
    await press(page, 'ArrowRight', 'ArrowRight', 'ArrowLeft');
    expect(await log()).toEqual(['#111111', 'empty', '#111111']);
    expect(await page.getByRole('textbox').inputValue()).toBe('#111111');
    await press(page, 'Tab');
    expect(await page.evaluate('document.activeElement.tagName')).toBe('INPUT');
    await page.close();
  });

  test('no color empties the value, and a slider starts a new one', async () => {
    const { page, log } = await stage.open('picker');
    await page.getByRole('radio', { name: 'No color' }).click();
    expect(await page.getByRole('radio', { name: 'No color' }).isChecked()).toBe(true);
    expect(await page.getByRole('textbox').inputValue()).toBe('');
    await page.getByRole('slider', { name: 'Hue' }).focus();
    await press(page, 'ArrowRight');
    const [first, second] = await log();
    expect(first).toBe('empty');
    expect(readHex(second)).toBe(second);
    await page.close();
  });

  test('the sliders keep the hue over black and gray', async () => {
    const { page, log } = await stage.open('custom');
    const [hue, saturation, brightness] = ['Hue', 'Saturation', 'Brightness'].map((label) =>
      page.getByRole('slider', { name: label }),
    ) as [ReturnType<Page['getByRole']>, ReturnType<Page['getByRole']>, ReturnType<Page['getByRole']>];
    expect(await hue.getAttribute('aria-valuetext')).toBe('0°');
    await hue.focus();
    await press(page, 'End');
    expect(await hue.getAttribute('aria-valuenow')).toBe('359');
    await saturation.focus();
    await press(page, 'Home');
    expect((await log()).at(-1)).toBe('#FFFFFF');
    expect(await hue.getAttribute('aria-valuenow')).toBe('359');
    await press(page, 'End');
    await brightness.focus();
    await press(page, 'Home');
    expect((await log()).at(-1)).toBe('#000000');
    expect(await hue.getAttribute('aria-valuenow')).toBe('359');
    expect(await saturation.getAttribute('aria-valuenow')).toBe('100');
    await press(page, 'End');
    expect((await log()).at(-1)).toBe('#FF0004');
    await page.close();
  });

  test('a hue can be chosen while the color is still gray', async () => {
    const { page, log } = await stage.open('gray');
    await page.getByRole('slider', { name: 'Hue' }).focus();
    await press(page, 'End');
    expect(await page.getByRole('slider', { name: 'Hue' }).getAttribute('aria-valuenow')).toBe('359');
    expect(await log()).toEqual([]);
    await page.close();
  });

  test('a code is typed, a wrong one is explained', async () => {
    const { page, log } = await stage.open('custom');
    const code = page.getByRole('textbox', { name: 'Hex code' });
    await code.fill('#00ff7f');
    expect(await log()).toEqual(['#00FF7F']);
    expect(await code.inputValue()).toBe('#00ff7f');
    await code.blur();
    expect(await code.inputValue()).toBe('#00FF7F');
    await code.fill('#00f');
    await code.press('Enter');
    expect((await log()).at(-1)).toBe('#0000FF');
    expect(await code.inputValue()).toBe('#0000FF');
    await code.fill('blue');
    expect(await code.getAttribute('aria-invalid')).toBeNull();
    await code.blur();
    expect(await code.getAttribute('aria-invalid')).toBe('true');
    expect(await page.getByText('Write a color like #1E90FF').count()).toBe(1);
    await page.getByRole('slider', { name: 'Hue' }).focus();
    await press(page, 'Home');
    expect(await code.inputValue()).toBe('#FF0000');
    expect(await code.getAttribute('aria-invalid')).toBeNull();
    await code.fill('');
    await code.blur();
    expect(await code.inputValue()).toBe('#FF0000');
    await page.close();
  });

  test('a list without sliders is required and invalid in its field', async () => {
    const { page, log } = await stage.open('list');
    const colors = page.getByRole('radiogroup');
    expect(await colors.getAttribute('aria-invalid')).toBe('true');
    expect(await colors.getAttribute('aria-required')).toBe('true');
    expect(await page.getByRole('slider').count()).toBe(0);
    expect(await page.getByRole('radio', { name: 'Yellow' }).isChecked()).toBe(true);
    await page.getByText('Label', { exact: false }).first().click();
    expect(await focused(page)).toBe('Yellow');
    await page.getByRole('radio', { name: 'White' }).click();
    expect(await log()).toEqual(['#FFFFFF']);
    await page.close();
  });

  test('a value that is not taken stays, and a disabled picker does nothing', async () => {
    const { page, log } = await stage.open('frozen');
    await page.getByRole('radio', { name: 'White' }).click();
    expect(await page.getByRole('radio', { name: 'Blue' }).isChecked()).toBe(true);
    expect(await log()).toEqual(['#FFFFFF']);
    await page.close();
    const off = await stage.open('off');
    expect(await off.page.getByRole('radio', { disabled: true }).count()).toBe(4);
    expect(await off.page.getByRole('slider', { disabled: true }).count()).toBe(3);
    expect(await off.page.getByRole('textbox', { disabled: true }).count()).toBe(1);
    await off.page.close();
  });

  test('the closed field keeps a draft until Done and gets the focus back', async () => {
    const { page, log } = await stage.open('field');
    const field = page.getByRole('combobox', { name: 'Light' });
    expect(await field.textContent()).toBe('Blue');
    await field.focus();
    await press(page, 'Enter');
    const dialog = page.getByRole('dialog', { name: 'Choose a color' });
    await dialog.getByRole('radio', { name: 'Yellow' }).click();
    await press(page, 'Escape');
    await dialog.waitFor({ state: 'detached' });
    await settle(page);
    expect(await log()).toEqual([]);
    expect(await focused(page)).toBe('Blue');
    await field.click();
    expect(await dialog.getByRole('radio', { name: 'Blue' }).isChecked()).toBe(true);
    await dialog.getByRole('textbox').fill('#123456');
    await dialog.getByRole('button', { name: 'Done' }).click();
    await dialog.waitFor({ state: 'detached' });
    expect(await log()).toEqual(['#123456']);
    expect(await field.textContent()).toBe('#123456');
    await page.getByRole('button', { name: 'Clear Light' }).click();
    expect((await log()).at(-1)).toBe('empty');
    expect(await field.textContent()).toBe('Choose a color');
    const label = page.getByRole('combobox', { name: 'Label' });
    expect(await label.getAttribute('aria-required')).toBe('true');
    await page.close();
  });

  test('all words can be replaced', async () => {
    const { page } = await stage.open('words');
    await page.getByRole('combobox', { name: 'Колір' }).click();
    const dialog = page.getByRole('dialog', { name: 'Оберіть колір' });
    for (const label of ['Відтінок', 'Насиченість', 'Яскравість'])
      expect(await dialog.getByRole('slider', { name: label }).count()).toBe(1);
    expect(await dialog.getByRole('textbox', { name: 'Код' }).count()).toBe(1);
    expect(await dialog.getByRole('button', { name: 'Готово' }).count()).toBe(1);
    await page.close();
  });

  test.each(['ltr', 'rtl'] as const)('the hues run the way of the slider: %s', async (dir) => {
    const { page, log } = await stage.open('custom', { dir });
    const box = (await page.getByRole('slider', { name: 'Hue' }).boundingBox())!;
    const at = dir === 'ltr' ? 0.3333 : 0.6667;
    await page.mouse.click(box.x + box.width * at, box.y + box.height / 2);
    const { h } = toHsv((await log()).at(-1)!);
    expect(Math.abs(h - 120)).toBeLessThan(12);
    const flip = await page
      .getByRole('slider', { name: 'Hue' })
      .locator('svg linearGradient')
      .first()
      .evaluate((el) => getComputedStyle(el.closest('svg')!.parentElement!).transform);
    expect(flip.startsWith('matrix(-1')).toBe(dir === 'rtl');
    await page.close();
  });

  test.each([320, 420])('nothing is cut on a window of %i', async (width) => {
    const { page } = await stage.open('field', { width, height: 640 });
    await page.getByRole('combobox', { name: 'Light' }).click();
    const out = await page.evaluate(
      `[...document.querySelectorAll('[role=dialog] [role=radio],[role=dialog] [role=slider],[role=dialog] [role=button]')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < 0 || b.right > innerWidth; }).length`,
    );
    expect(out).toBe(0);
    await page.close();
  });

  test.runIf(name === 'chromium')(
    'the words are readable in every theme',
    async () => {
      const low = await inThemes(async (theme, mode) => {
        const spots: unknown[] = [];
        for (const scene of ['picker', 'list', 'field']) {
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
  const stage = useStage('chromium', './colors.scene.tsx', os);

  test('parts are named together with the field', async () => {
    const { page } = await stage.open('picker');
    expect(await page.getByRole('radio', { name: 'Light, Blue' }).count()).toBe(1);
    expect(await page.getByRole('textbox', { name: 'Light, Hex code' }).count()).toBe(1);
    expect(await page.locator('[aria-label="Light, Hue"]').count()).toBe(1);
    await page.close();
  });
});
