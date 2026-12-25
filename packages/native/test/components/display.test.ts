import { describe, expect, test } from 'vitest';
import { BROWSERS, inThemes, lowContrast, settle, useStage } from './harness';

const turnsOf = (seen: readonly number[]): number => {
  let [turns, way, far] = [0, 0, seen[0]!];
  for (const at of seen) {
    const next = Math.sign(at - far);
    const isBack = next !== way && Math.abs(at - far) > 20;
    if (isBack && way !== 0) turns++;
    if (isBack) way = next;
    if (isBack || next === way) far = at;
  }
  return turns;
};
const OFTEN = { interval: 20, timeout: 15000 };

const OUTSIDE = `[...document.querySelectorAll('#app *')].filter((e) => {
  if (e.closest('[role=tablist],svg')) return false;
  const b = e.getBoundingClientRect(); return b.width && (b.left < -1 || b.right > innerWidth + 1);
}).map((e) => e.outerHTML.slice(0, 120))`;

describe.each(BROWSERS)('%s', (name) => {
  const stage = useStage(name, './display.scene.tsx');

  test('an avatar has a name, and a broken photo leaves the initials', async () => {
    const { page } = await stage.open('marks');
    expect(await page.getByRole('img', { name: 'Olha Petrenko' }).textContent()).toBe('OP');
    await expect.poll(() => page.getByTestId('lost').locator('img').count()).toBe(0);
    expect(await page.getByTestId('photo').locator('img').count()).toBe(1);
    expect(await page.getByTestId('silent').getAttribute('aria-hidden')).toBe('true');
    await page.close();
  });

  test('badges keep their size, dots and trends have names', async () => {
    const { page } = await stage.open('marks');
    for (const kind of ['info', 'done', 'warning', 'error'])
      expect(await page.getByRole('img', { name: `Dot ${kind}` }).count()).toBe(1);
    expect(await page.getByRole('img', { name: 'Up' }).count()).toBe(4);
    expect(await page.getByText('Tone a', { exact: true }).count()).toBe(1);
    expect(await page.getByRole('heading', { name: 'Accounts', level: 1 }).count()).toBe(1);
    await page.close();
  });

  test('messages have live roles and spoken kinds', async () => {
    const { page } = await stage.open('messages');
    expect(await page.getByRole('alert').count()).toBe(1);
    expect(await page.getByRole('alert').getByRole('img', { name: 'Error' }).count()).toBe(1);
    expect(await page.getByRole('status').getByRole('img', { name: 'Warning' }).count()).toBe(1);
    expect(await page.getByRole('status', { name: 'Hidden words' }).count()).toBe(1);
    expect(await page.getByText('Hidden words').count()).toBe(0);
    expect(await page.getByTestId('loading').getAttribute('aria-busy')).toBe('true');
    expect(await page.getByRole('heading', { name: 'No notes', level: 3 }).count()).toBe(1);
    await page.close();
  });

  test('a placeholder moves only when motion is allowed', async () => {
    for (const reducedMotion of ['reduce', 'no-preference'] as const) {
      const { page } = await stage.open('messages', { context: { reducedMotion } });
      const read = () => page.getByTestId('bone').evaluate((el) => getComputedStyle(el).opacity);
      const first = await read();
      if (reducedMotion === 'no-preference') await expect.poll(read).not.toBe(first);
      else {
        await settle(page);
        expect(await read()).toBe(first);
      }
      await page.close();
    }
  });

  test.each(['reduce', 'no-preference'] as const)(
    'progress gives its value to all: motion %s',
    async (reducedMotion) => {
      const { page } = await stage.open('data', { context: { reducedMotion } });
      const bar = page.getByRole('progressbar', { name: 'Budget' });
      const share = () =>
        bar.evaluate((el) => el.children[1]!.getBoundingClientRect().width / el.getBoundingClientRect().width);
      expect(await bar.getAttribute('aria-valuenow')).toBe('25');
      expect(await bar.getAttribute('aria-valuetext')).toBe('25%');
      expect(await share()).toBeCloseTo(0.25, 2);
      expect(await page.getByTestId('steps').getAttribute('aria-valuetext')).toBe('3 of 5');
      await page.getByRole('button', { name: 'More' }).click();
      await expect.poll(share).toBeCloseTo(0.8, 2);
      expect(await page.getByRole('progressbar', { name: 'Goal' }).textContent()).toBe('80%');
      await page.getByRole('button', { name: 'Unknown' }).click();
      expect(await bar.getAttribute('aria-valuenow')).toBeNull();
      expect(await bar.getAttribute('aria-valuetext')).toBe('Counting');
      await page.close();
    },
  );

  test.each(['ltr', 'rtl'] as const)('a waiting bar stays in its track: %s', async (dir) => {
    const { page } = await stage.open('data', { dir, context: { reducedMotion: 'no-preference' } });
    const seen: number[] = [];
    const least: number[] = [];
    const look = async () => {
      const [left, right] = (await page.getByTestId('waiting').evaluate((el) => {
        const [a, b] = [el.getBoundingClientRect(), el.children[1]!.getBoundingClientRect()];
        return [b.left - a.left, a.right - b.right];
      })) as [number, number];
      least.push(Math.min(left, right));
      seen.push(left);
      return turnsOf(seen);
    };
    await expect.poll(look, OFTEN).toBeGreaterThan(1);
    expect(Math.min(...least)).toBeGreaterThan(-1);
    await page.close();
  });

  test('the bar of a busy button stays inside, also from right to left', async () => {
    const { page } = await stage.open('data', { dir: 'rtl', context: { reducedMotion: 'no-preference' } });
    const rooms: number[] = [];
    const least: number[] = [];
    const look = async () => {
      const [left, right] = (await page.getByTestId('busy').evaluate((el) => {
        const all = [el, ...el.querySelectorAll('[aria-hidden=true] > div')].map((one) => one.getBoundingClientRect());
        return [all.at(-1)!.left - all[0]!.left, all[0]!.right - all.at(-1)!.right];
      })) as [number, number];
      least.push(Math.min(left, right));
      rooms.push(left);
      return turnsOf(rooms);
    };
    await expect.poll(look, OFTEN).toBeGreaterThan(1);
    expect(Math.min(...least)).toBeGreaterThan(-1);
    await page.close();
  });

  test('rows press, their actions are apart, and tasks are checkboxes', async () => {
    const { page, log } = await stage.open('lists');
    const list = page.getByTestId('list');
    expect(await list.getByRole('listitem').count()).toBe(6);
    const bank = list.getByRole('button', { name: /Bank/ });
    expect(await bank.getAttribute('aria-current')).toBe('true');
    await bank.click();
    await list.getByRole('button', { name: 'Cash', exact: true }).click();
    await list.getByRole('button', { name: 'More about cash' }).click();
    await list.getByRole('button', { name: 'Closed' }).click({ force: true });
    expect(await log()).toEqual(['bank', 'cash', 'more']);
    const milk = list.getByRole('checkbox', { name: /Buy milk/ });
    expect(await milk.isChecked()).toBe(false);
    await milk.focus();
    await page.keyboard.press('Space');
    expect(await milk.isChecked()).toBe(true);
    const home = list.getByRole('checkbox', { name: 'Call home' });
    await home.click();
    expect(await home.isChecked()).toBe(false);
    expect(await list.getByRole('checkbox', { name: 'Some of them' }).getAttribute('aria-checked')).toBe('mixed');
    expect(await page.getByText('Nothing yet').count()).toBe(1);
    await page.close();
  });

  test('a disclosure opens with a press and with keys', async () => {
    const { page, log } = await stage.open('lists');
    const button = page.getByRole('button', { name: /^Details/ });
    expect(await button.getAttribute('aria-expanded')).toBe('false');
    expect(await page.getByText('Hidden words').count()).toBe(0);
    await button.click();
    expect(await page.getByText('Hidden words').isVisible()).toBe(true);
    await page.keyboard.press('Enter');
    expect(await button.getAttribute('aria-expanded')).toBe('false');
    expect(await page.getByText('Hidden words').isVisible()).toBe(false);
    expect(await log()).toEqual(['details true', 'details false']);
    await page.close();
  });

  test.each(['ltr', 'rtl'] as const)('tabs follow the arrow keys and skip a disabled one: %s', async (dir) => {
    const { page, log } = await stage.open('tabs', { dir });
    const list = page.getByRole('tablist', { name: 'Period' });
    const [next, back] = dir === 'ltr' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
    await page.keyboard.press('Tab');
    for (const key of [next, next, next, back]) await page.keyboard.press(key!);
    expect(await log()).toEqual(['week', 'year', 'day', 'year']);
    const year = list.getByRole('tab', { name: 'Year' });
    expect(await year.getAttribute('aria-selected')).toBe('true');
    expect(await year.evaluate((el) => el === document.activeElement)).toBe(true);
    expect(await list.locator('[tabindex="0"]').count()).toBe(1);
    expect(await page.getByRole('tabpanel', { name: 'Year' }).first().textContent()).toBe('Year panel');
    await page.close();
  });

  test('manual tabs wait for Enter', async () => {
    const { page } = await stage.open('tabs');
    const list = page.getByRole('tablist', { name: 'Manual' });
    const selected = () => list.locator('[aria-selected=true]').textContent();
    await list.getByRole('tab', { name: 'Week' }).focus();
    await page.keyboard.press('ArrowRight');
    expect(await selected()).toBe('Week');
    await page.keyboard.press('Enter');
    expect(await selected()).toBe('Year');
    await page.keyboard.press('Home');
    await page.keyboard.press('Space');
    expect(await selected()).toBe('Day');
    await page.close();
  });

  test.each(['ltr', 'rtl'] as const)('long words stay on a narrow screen: %s', async (dir) => {
    const { page } = await stage.open('long', { width: 320, dir });
    expect(await page.evaluate(OUTSIDE)).toEqual([]);
    await page.close();
  });

  test('a screen scrolls between its header and footer, with the insets', async () => {
    const { page } = await stage.open('page', { height: 500 });
    const box = async (role: 'heading' | 'button') => (await page.getByRole(role).first().boundingBox())!;
    const [head, save, screen] = await Promise.all([
      box('heading'),
      box('button'),
      page.getByTestId('screen').boundingBox(),
    ]);
    expect(head.y - screen!.y).toBeGreaterThanOrEqual(30);
    expect(screen!.y + screen!.height - save.y - save.height).toBeGreaterThanOrEqual(24);
    await page.getByText('Line 39').scrollIntoViewIfNeeded();
    expect((await box('heading')).y).toBe(head.y);
    expect((await box('button')).y).toBe(save.y);
    await page.close();
  });

  test.runIf(name === 'chromium')('forced colors keep the state of a bar, a tab and a row', async () => {
    const { page } = await stage.open('data', { context: { forcedColors: 'active' } });
    const fill = await page.getByTestId('bar').evaluate((el) => getComputedStyle(el.children[1]!).borderTopWidth);
    expect(fill).toBe('14px');
    await page.evaluate(`show('tabs', {})`);
    await settle(page);
    const line = await page.evaluate(`Math.max(...[...document.querySelector('[role=tab][aria-selected=true]').children]
      .map((el) => parseFloat(getComputedStyle(el).borderBottomWidth)))`);
    expect(line).toBe(4);
    await page.evaluate(`show('lists', {})`);
    await settle(page);
    const mark = await page.evaluate(
      `getComputedStyle(document.querySelector('[aria-current=true]').firstElementChild).borderLeftWidth`,
    );
    expect(mark).toBe('4px');
    await page.close();
  });

  test.runIf(name === 'chromium')(
    'text is readable in every theme',
    async () => {
      const low = await inThemes(async (theme, mode) => {
        const spots: unknown[] = [];
        for (const scene of ['marks', 'messages', 'lists', 'tabs']) {
          const { page } = await stage.open(scene, { theme, mode, width: 760, height: 1500 });
          const least = theme === 'paper' && scene === 'marks' ? 2.8 : 4.5;
          for (const spot of await lowContrast(page, least))
            if (spot[0] !== 'P') spots.push([theme, mode, scene, ...spot]);
          await page.close();
        }
        return spots;
      });
      expect(low).toEqual([]);
    },
    180000,
  );

  test('themes change without an error', async () => {
    const { page, problems } = await stage.open('data');
    await page.evaluate(`show('tabs', { theme: 'keys', mode: 'dark' })`);
    await settle(page);
    expect(problems).toEqual([]);
    await page.close();
  });
});
