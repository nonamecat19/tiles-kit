import { describe, expect, test } from 'vitest';
import type { Locator, Page } from 'playwright-core';
import { BROWSERS, inThemes, lowContrast, settle, useStage } from './harness';
import { fingerOf } from './touch';

const attr = (at: Locator, name: string) => at.getAttribute(name);
const described = (at: Locator): Promise<string> =>
  at.evaluate((el) =>
    (el.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => el.ownerDocument.getElementById(id)?.textContent ?? '')
      .join(' '),
  );
const isFocused = (at: Locator) => at.evaluate((el) => el === el.ownerDocument.activeElement);
const escapes = (page: Page) =>
  page.evaluate(
    `[...document.querySelectorAll('#app *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 1 && (b.left < -1 || b.right > innerWidth + 1); }).map((e) => e.outerHTML.slice(0, 120))`,
  );

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, './controls.scene.tsx');

  test('a field names its input, and the hint and the error describe it', async () => {
    const { page, log } = await stage.open('texts');
    const input = page.getByRole('textbox', { name: 'Name *' });
    expect(await attr(input, 'aria-required')).toBe('true');
    expect(await attr(input, 'aria-invalid')).toBeNull();
    expect(await described(input)).toBe('As in the passport');
    await page.getByText('Name *').click();
    expect(await isFocused(input)).toBe(true);
    await input.fill('An');
    await input.fill('');
    expect(await attr(input, 'aria-invalid')).toBe('true');
    expect(await described(input)).toBe('As in the passport Write a name');
    expect(await log()).toEqual(['name An', 'name ']);
    await page.close();
  });

  test('inputs: controlled, disabled, read only, and a password that can be shown', async () => {
    const { page } = await stage.open('texts');
    const kept = page.getByRole('textbox', { name: 'Kept' });
    await kept.press('End');
    await kept.pressSequentially('1234');
    expect(await kept.inputValue()).toBe('fixed12');
    expect(await page.getByRole('textbox', { name: 'Off' }).isDisabled()).toBe(true);
    expect(await page.getByRole('textbox', { name: 'Read' }).isEditable()).toBe(false);
    const secret = page.locator('input[type=password]');
    expect(await secret.count()).toBe(1);
    await page.getByRole('button', { name: 'Show' }).click();
    expect(await secret.count()).toBe(0);
    expect(await attr(page.getByRole('button', { name: 'Show' }), 'aria-pressed')).toBe('true');
    expect(await page.getByRole('textbox', { name: 'Password' }).inputValue()).toBe('secret');
    await page.close();
  });

  test('a textarea counts, and too long a text is invalid', async () => {
    const { page } = await stage.open('texts');
    const area = page.getByRole('textbox', { name: 'Comment' });
    await area.fill('abc');
    expect(await page.getByText('2 characters left').count()).toBe(1);
    await area.press('End');
    await area.press('Enter');
    await area.pressSequentially('def');
    expect(await area.inputValue()).toBe('abc\ndef');
    expect(await page.getByText('2 characters too many').count()).toBe(1);
    expect(await attr(area, 'aria-invalid')).toBe('true');
    await expect
      .poll(() => page.getByRole('status').allTextContents(), { timeout: 4000 })
      .toContain('2 characters too many');
    await page.close();
  });

  test('a search clears with its button and with Escape', async () => {
    const { page, log } = await stage.open('texts');
    const box = page.getByRole('searchbox', { name: 'Find', exact: true });
    expect(await page.getByRole('button', { name: 'Clear' }).count()).toBe(0);
    await box.fill('tea');
    await page.getByRole('button', { name: 'Clear' }).click();
    expect(await box.inputValue()).toBe('');
    expect(await isFocused(box)).toBe(true);
    await box.fill('jam');
    await box.press('Escape');
    expect(await box.inputValue()).toBe('');
    expect(await log()).toEqual(['find tea', 'find ', 'clear', 'find jam', 'find ', 'clear']);
    await page.close();
  });

  test('a checkbox and a switch change by press and by Space, and speak', async () => {
    const { page, log } = await stage.open('toggles');
    const report = page.getByRole('checkbox', { name: 'Send a report', exact: true });
    expect(await described(report)).toBe('Every Monday');
    await report.click();
    expect(await attr(report, 'aria-checked')).toBe('true');
    await report.press('Space');
    expect(await attr(report, 'aria-checked')).toBe('false');
    const stuck = page.getByRole('checkbox', { name: 'Stuck' });
    await stuck.click();
    expect(await attr(stuck, 'aria-checked')).toBe('false');
    const some = page.getByRole('checkbox', { name: 'Some' });
    expect(await attr(some, 'aria-checked')).toBe('mixed');
    await some.click();
    expect(await attr(stuck, 'aria-checked')).toBe('true');
    const off = page.getByRole('checkbox', { name: 'Off' });
    await off.click({ force: true });
    expect(await attr(off, 'aria-disabled')).toBe('true');
    const bare = page.getByRole('checkbox', { name: 'Bare' });
    expect([await attr(bare, 'aria-required'), await attr(bare, 'aria-invalid')]).toEqual(['true', 'true']);
    const heating = page.getByRole('switch', { name: 'Heating' });
    await heating.press('Space');
    expect(await attr(heating, 'aria-checked')).toBe('true');
    expect(await attr(page.getByRole('switch', { name: 'Off switch' }), 'aria-disabled')).toBe('true');
    expect(await log()).toEqual(['report true', 'report false', 'stuck true', 'heating true']);
    await page.close();
  });

  test('the ring of a checkbox is around its box and only for the keyboard', async () => {
    const { page } = await stage.open('toggles');
    const report = page.getByRole('checkbox', { name: 'Send a report', exact: true });
    const rings = () =>
      report.evaluate((el) => {
        const style = (one: Element) => getComputedStyle(one);
        const drawn = (one: Element) => style(one).outlineStyle === 'solid' && style(one).outlineWidth === '3px';
        return [drawn(el), [...el.querySelectorAll('*')].filter(drawn).length];
      });
    await report.click();
    expect(await rings()).toEqual([false, 0]);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    expect(await rings()).toEqual([false, 1]);
    await page.close();
  });

  test('radios are one stop, and the arrows choose', async () => {
    const { page, log } = await stage.open('toggles');
    const plan = page.getByRole('radiogroup', { name: 'Plan *' });
    expect(await attr(plan, 'aria-required')).toBe('true');
    expect(await described(plan)).toBe('You can change it');
    const radio = (label: string) => plan.getByRole('radio', { name: label });
    const stops = () => plan.getByRole('radio').evaluateAll((all) => all.map((one) => (one as HTMLElement).tabIndex));
    expect(await stops()).toEqual([0, -1, -1]);
    await radio('Day').press('ArrowDown');
    expect(await isFocused(radio('Month'))).toBe(true);
    expect(await attr(radio('Month'), 'aria-checked')).toBe('true');
    expect(await stops()).toEqual([-1, -1, 0]);
    await page.keyboard.press('ArrowRight');
    await radio('Week').click({ force: true });
    expect(await attr(radio('Day'), 'aria-checked')).toBe('true');
    expect(await log()).toEqual(['plan month', 'plan day']);
    const wrong = page.getByRole('radiogroup', { name: 'Wrong' });
    expect(await attr(wrong, 'aria-invalid')).toBe('true');
    expect(await attr(page.getByRole('checkbox', { name: 'By mail' }), 'aria-invalid')).toBe('true');
    expect(await attr(page.getByRole('switch', { name: 'At night' }), 'aria-invalid')).toBeNull();
    expect(await described(wrong)).toContain('Choose one');
    expect(await attr(wrong.getByRole('radio'), 'aria-disabled')).toBe('true');
    await page.close();
  });

  test('segments hold radios or checkboxes, and right to left turns the arrows', async () => {
    const { page, log } = await stage.open('toggles', { dir: 'rtl' });
    const view = page.getByRole('radiogroup', { name: 'View' });
    await view.getByRole('radio', { name: 'List' }).click();
    await page.keyboard.press('ArrowLeft');
    expect(await isFocused(view.getByRole('radio', { name: 'Grid' }))).toBe(true);
    await page.keyboard.press('ArrowRight');
    expect(await log()).toEqual(['view list', 'view grid', 'view list']);
    const days = page.getByRole('group', { name: 'Days' });
    await days.getByRole('checkbox', { name: 'Mon' }).click();
    expect(await days.getByRole('checkbox', { checked: true }).count()).toBe(2);
    await page.close();
  });

  test('chips: a plain one is text, others toggle or go away', async () => {
    const { page, log } = await stage.open('chips');
    expect(await attr(page.getByTestId('plain'), 'role')).toBeNull();
    const vegan = page.getByRole('button', { name: 'Vegan' });
    expect(await attr(vegan, 'aria-pressed')).toBe('false');
    await vegan.press('Space');
    expect(await attr(vegan, 'aria-pressed')).toBe('true');
    await page.getByRole('button', { name: 'Off' }).click({ force: true });
    await page.getByRole('button', { name: 'Remove milk' }).press('Enter');
    await page.getByRole('button', { name: 'Remove tea' }).click({ force: true });
    expect(await log()).toEqual(['remove']);
    await page.close();
  });

  test('a slider moves by drag and by keys, and speaks its value', async () => {
    const { page, log } = await stage.open('numbers');
    const slider = page.getByRole('slider', { name: 'Volume' });
    const now = () => attr(slider, 'aria-valuenow');
    expect(await attr(slider, 'aria-valuetext')).toBe('30 %');
    expect(await described(slider)).toBe('In percent');
    await slider.press('ArrowRight');
    await slider.press('ArrowDown');
    await slider.press('PageUp');
    expect(await now()).toBe('40');
    await slider.press('End');
    await slider.press('ArrowUp');
    await slider.press('Home');
    expect(await log()).toEqual(['volume 35', 'volume 30', 'volume 40', 'volume 100', 'volume 0']);
    const box = (await slider.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + 20);
    await page.mouse.down();
    await expect.poll(now).toBe('50');
    await page.mouse.move(box.x + box.width + 10, box.y + 60, { steps: 4 });
    await page.mouse.up();
    await expect.poll(now).toBe('100');
    expect(await page.getByText('100 %').count()).toBe(1);
    const fine = page.getByRole('slider', { name: 'Fine' });
    await fine.press('ArrowRight');
    expect(await attr(fine, 'aria-valuenow')).toBe('0.51');
    await page.getByTestId('off').click({ force: true });
    expect(await attr(page.getByTestId('off'), 'aria-valuenow')).toBe('70');
    expect(await attr(page.getByTestId('off'), 'tabindex')).toBe('-1');
    await page.close();
  });

  test('a held thumb does not jump, and right to left turns the slider', async () => {
    const { page } = await stage.open('numbers', { dir: 'rtl', theme: 'porcelain' });
    const slider = page.getByRole('slider', { name: 'Volume' });
    const box = (await slider.boundingBox())!;
    const pad = 22;
    const at = box.x + box.width - pad - 0.3 * (box.width - 2 * pad);
    await page.mouse.move(at + 9, box.y + 20);
    await page.mouse.down();
    await settle(page);
    expect(await attr(slider, 'aria-valuenow')).toBe('30');
    await page.mouse.move(at + 9 - 0.2 * (box.width - 2 * pad), box.y + 20, { steps: 4 });
    await page.mouse.up();
    await expect.poll(() => attr(slider, 'aria-valuenow')).toBe('50');
    await slider.press('ArrowRight');
    expect(await attr(slider, 'aria-valuenow')).toBe('45');
    await page.close();
  });

  test.runIf(name === 'chromium')('a scroll of the page that starts on a slider keeps its value', async () => {
    const { page, log } = await stage.open('scrolling', { context: { hasTouch: true } });
    await page.addStyleTag({ content: 'html, body, #app { height: auto !important }' });
    const slider = page.getByRole('slider', { name: 'Page' });
    const box = (await slider.boundingBox())!;
    const [x, y] = [box.x + 30, box.y + box.height / 2];
    const finger = await fingerOf(page);
    await page.evaluate(`window.ended = new Promise((done) => addEventListener('scrollend', () => done(true)));0`);
    await finger.down([x, y]);
    for (let i = 1; i <= 15; i++) await finger.move([x, y - i * 8]);
    await finger.up();
    expect(await page.evaluate('ended')).toBe(true);
    expect(await page.evaluate('scrollY')).toBeGreaterThan(50);
    expect(await attr(slider, 'aria-valuenow')).toBe('50');
    expect((await log()).at(-1)).toBe('50');
    await page.evaluate('scrollTo(0, 0)');
    await page.touchscreen.tap(x, y);
    await expect.poll(() => attr(slider, 'aria-valuenow')).not.toBe('50');
    await page.close();
  });

  test('a range keeps its order and its gap', async () => {
    const { page, log } = await stage.open('numbers');
    const group = page.getByRole('group', { name: 'Price' });
    const [low, high] = [group.getByRole('slider', { name: 'From' }), group.getByRole('slider', { name: 'To' })];
    await low.press('End');
    expect(await attr(low, 'aria-valuenow')).toBe('60');
    await high.press('Home');
    expect(await attr(high, 'aria-valuenow')).toBe('70');
    await low.press('Home');
    const box = (await group.boundingBox())!;
    await page.mouse.click(box.x + box.width - 18, box.y + 20);
    await expect.poll(() => attr(high, 'aria-valuenow')).toBe('99');
    expect(await isFocused(high)).toBe(true);
    expect(await log()).toEqual(['price 60-70', 'price 0-70', 'price 0-99']);
    expect(await page.getByText('0 – 99').count()).toBe(1);
    await page.close();
  });

  test('a stepper steps, takes typed numbers and stays in its limits', async () => {
    const { page, log } = await stage.open('numbers');
    const guests = page.getByRole('spinbutton', { name: 'Guests' });
    const more = page.getByRole('button', { name: 'Increase, Guests' });
    await more.click();
    await guests.press('ArrowUp');
    expect(await attr(more, 'aria-disabled')).toBe('true');
    expect(await attr(guests, 'aria-valuenow')).toBe('4');
    await guests.press('ArrowDown');
    await guests.fill('');
    await guests.fill('9');
    await guests.blur();
    expect(await guests.inputValue()).toBe('4');
    expect(await log()).toEqual(['guests 3', 'guests 4', 'guests 3', 'guests null', 'guests 4']);
    const kept = page.getByRole('spinbutton', { name: 'Kept' });
    await page.getByRole('button', { name: 'Add, Kept' }).click();
    expect(await kept.inputValue()).toBe('5.5');
    await kept.fill('7,5');
    await kept.blur();
    expect(await kept.inputValue()).toBe('7.5');
    expect(await page.getByRole('spinbutton', { name: 'Off stepper' }).isDisabled()).toBe(true);
    await page.close();
  });

  test('a rating is a group of radios, or an image when read only', async () => {
    const { page, log } = await stage.open('numbers');
    const score = page.getByRole('radiogroup', { name: 'Score', exact: true });
    await score.getByRole('radio', { name: '3 of 5' }).click();
    await page.keyboard.press('ArrowRight');
    expect(await attr(score.getByRole('radio', { name: '4 of 5' }), 'aria-checked')).toBe('true');
    await score.getByRole('radio', { name: 'No score' }).press('Space');
    expect(await log()).toEqual(['score 3', 'score 4', 'score 0']);
    await page.getByRole('radiogroup', { name: 'Off score' }).getByRole('radio').first().click({ force: true });
    expect(await page.getByRole('img', { name: 'Average: 3.5 of 5' }).count()).toBe(1);
    expect((await log()).length).toBe(3);
    await page.close();
  });

  test.each([420, 900])('a select opens a list, moves by keys and returns the focus: %i px', async (width) => {
    const { page, log } = await stage.open('lists', { width });
    const select = page.getByRole('combobox', { name: 'Fruit' });
    expect(await described(select)).toBe('One of them');
    expect(await select.textContent()).toBe('Choose');
    await select.press('ArrowDown');
    const option = (label: string) => page.getByRole('option', { name: label });
    await expect.poll(() => isFocused(option('Apple'))).toBe(true);
    expect(await page.getByRole('dialog', { name: 'Fruit' }).count()).toBe(1);
    expect(await page.getByRole('listbox', { name: 'Fruit' }).count()).toBe(1);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    expect(await isFocused(option('Cherry'))).toBe(true);
    await page.keyboard.press('b');
    expect(await isFocused(option('Banana'))).toBe(true);
    await page.keyboard.press('Enter');
    await expect.poll(() => isFocused(select)).toBe(true);
    expect(await select.textContent()).toBe('Banana');
    expect(await page.getByRole('option').count()).toBe(0);
    await select.click();
    await expect.poll(() => isFocused(option('Banana'))).toBe(true);
    expect(await attr(option('Banana'), 'aria-selected')).toBe('true');
    await option('Berry').click({ force: true });
    await page.keyboard.press('Escape');
    await expect.poll(() => page.getByRole('option').count()).toBe(0);
    await select.click();
    await option('Cherry').click();
    expect(await log()).toEqual(['fruit banana', 'fruit cherry']);
    await select.press('Enter');
    await expect.poll(() => page.getByRole('option').count()).toBe(4);
    await page.mouse.click(5, 5);
    await expect.poll(() => page.getByRole('option').count()).toBe(0);
    const off = page.getByRole('combobox', { name: 'Off' });
    await off.click({ force: true });
    expect(await page.getByRole('option').count()).toBe(0);
    expect(await attr(off, 'aria-disabled')).toBe('true');
    await page.close();
  });

  test('an open list follows its field when the window changes', async () => {
    const { page } = await stage.open('lists', { width: 700 });
    const select = page.getByRole('combobox', { name: 'Fruit' });
    await select.click();
    const panel = page.getByTestId('fruit-options');
    await panel.waitFor();
    await page.setViewportSize({ width: 1000, height: 800 });
    const [field, list] = [async () => (await select.boundingBox())!, async () => (await panel.boundingBox())!];
    await expect.poll(async () => (await field()).width).toBe(960);
    await expect.poll(async () => (await list()).width).toBe(960);
    expect((await list()).x).toBe((await field()).x);
    await page.close();
  });

  test('the list of a select stays on the screen', async () => {
    const { page } = await stage.open('lists', { width: 900, height: 330 });
    await page.getByTestId('fruit').click();
    const list = (await page.getByTestId('fruit-options').boundingBox())!;
    expect(list.y).toBeGreaterThanOrEqual(0);
    expect(list.y + list.height).toBeLessThanOrEqual(330);
    await page.close();
  });

  test('tags are added, refused twice, and removed', async () => {
    const { page, log } = await stage.open('lists');
    const input = page.getByRole('textbox', { name: 'Labels' });
    await input.pressSequentially('work,');
    await input.pressSequentially('home');
    await input.press('Enter');
    expect(await isFocused(input)).toBe(true);
    expect(await page.getByRole('status').first().textContent()).toBe('Already there: home');
    await input.fill('late');
    await input.blur();
    const list = page.getByRole('list', { name: 'Tags' }).first();
    expect(await list.getByRole('listitem').allTextContents()).toEqual(['home', 'work', 'late']);
    await page.getByRole('button', { name: 'Remove work' }).press('Enter');
    expect(await isFocused(page.getByRole('button', { name: 'Remove late' }))).toBe(true);
    await input.press('Backspace');
    expect(await log()).toEqual(['tags home|work', 'tags home|work|late', 'tags home|late', 'tags home']);
    const kept = page.getByRole('textbox', { name: 'Kept' });
    for (const tag of ['b', 'c']) {
      await kept.fill(tag);
      await kept.press('Enter');
    }
    expect(await page.getByRole('button', { name: /^Remove [abc]$/ }).count()).toBe(2);
    expect(await page.getByRole('button', { name: 'Remove x' }).count()).toBe(0);
    await page.close();
  });

  test.each(['ltr', 'rtl'] as const)('long text wraps on a narrow screen: %s', async (dir) => {
    const { page } = await stage.open('long', { width: 320, dir });
    expect(await escapes(page)).toEqual([]);
    await page.close();
  });

  test.runIf(name === 'chromium')('forced colors keep the state visible', async () => {
    const { page } = await stage.open('gallery', { theme: 'keys', width: 1160, context: { forcedColors: 'active' } });
    const box = page.getByRole('checkbox', { name: 'Send a report', exact: true });
    expect(await attr(box.locator('svg path').first(), 'fill')).toBe('CanvasText');
    const border = (at: Locator) => at.evaluate((el) => getComputedStyle(el.firstElementChild!).borderTopWidth);
    expect(await border(page.getByRole('button', { name: 'On', exact: true }))).toBe('3px');
    expect(await border(page.getByRole('button', { name: 'Off', exact: true }))).toBe('1px');
    expect(await border(page.getByRole('radio', { name: 'Week' }))).toBe('3px');
    await page.close();
  });

  test.runIf(name === 'chromium')('a small control can be touched outside its paint', async () => {
    const { page, log } = await stage.open('chips', { context: { hasTouch: true, isMobile: true } });
    const box = (await page.getByRole('button', { name: 'Vegan' }).boundingBox())!;
    expect(box.height).toBeCloseTo(36, 1);
    await page.touchscreen.tap(box.x + 20, box.y - 3);
    await settle(page);
    expect(await attr(page.getByRole('button', { name: 'Vegan' }), 'aria-pressed')).toBe('true');
    expect(await log()).toEqual([]);
    await page.close();
  });

  test.runIf(name === 'chromium')(
    'text is readable in every theme',
    async () => {
      const low = await inThemes(async (theme, mode) => {
        const spots: unknown[] = [];
        const { page } = await stage.open('gallery', { theme, mode, width: 1160, height: 1300 });
        for (const spot of await lowContrast(page)) spots.push([theme, mode, ...spot]);
        await page.close();
        return spots;
      });
      expect(low).toEqual([]);
    },
    90000,
  );
});

describe.runIf(BROWSERS.includes('chromium'))('on a device that mirrors left and right', () => {
  const stage = useStage('chromium', './controls.scene.tsx', 'ios');

  test('the list of a select opens at its field', async () => {
    const { page } = await stage.open('corner', { width: 800, dir: 'rtl', isMirrored: true });
    const field = page.getByTestId('corner');
    await field.click();
    const panel = page.getByTestId('corner-options');
    await panel.waitFor();
    const [from, list] = [(await field.boundingBox())!, (await panel.boundingBox())!];
    expect(from.x).toBe(480);
    expect([list.x, list.width]).toEqual([from.x, from.width]);
    await page.close();
  });
});
