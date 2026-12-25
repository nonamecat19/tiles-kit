import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { ACTS, KEYS, START, field, shown } from './forms.acts';
import { bundle, load } from './harness';

let script = '';
beforeAll(async () => {
  script = await bundle('./forms.client.ts');
}, 60000);

const locks = (page: Page) =>
  page.evaluate(
    `[...document.querySelectorAll('input,textarea,select')].map((one) => one.matches(':disabled')).reduce((all, one) => all.includes(one) ? all : [...all, one], [])`,
  );

const looks = (page: Page) =>
  page.evaluate(`(() => {
    const at = (label) => [...document.querySelectorAll('[data-tk="field"]')].find((f) => f.querySelector('label').textContent.trim() === label);
    const [pay, volume] = [at('Pay'), at('Volume')];
    return {
      volume: [volume.querySelector('output').textContent, volume.querySelector('input').style.getPropertyValue('--_v')],
      pay: [pay.querySelector('output').textContent, pay.querySelector('[data-tk=range]').style.getPropertyValue('--_lo')],
      count: at('Note').querySelector('[data-part="count"]').textContent,
      clear: at('Find').querySelector('[data-part="clear"]').hidden,
      more: at('Guests').querySelector('[data-part="more"]').getAttribute('aria-disabled'),
    };
  })()`);

const WRITTEN = {
  name: 'Eve',
  secret: 's',
  note: 'four',
  room: 'hall',
  volume: 75,
  guests: 9,
  seats: null,
  pay: [40, 60],
  skills: ['Rust', 'Zig'],
  query: '',
  stars: 1,
  photos: [],
  terms: true,
  snap: false,
  seam: 'wide',
};
const LOOKS = {
  volume: ['75', '0.75'],
  pay: ['40 – 60', '0.4'],
  count: '6 characters left',
  clear: true,
  more: 'true',
};
const EMPTY = {
  name: '',
  secret: '',
  note: '',
  volume: 50,
  guests: null,
  seats: null,
  pay: [0, 100],
  skills: [],
  query: '',
  stars: 0,
  photos: [],
  terms: false,
  snap: false,
  seam: null,
};

describe.each(BROWSERS)('forms in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const open = async (story: string) => {
    const opened = await load(browser, script, { story });
    await opened.page.waitForSelector('[data-tk="tags"][data-live]');
    const read = async (key = ''): Promise<unknown> =>
      JSON.parse((await opened.page.evaluate(`read('${key}')`)) as string) as unknown;
    return { ...opened, read };
  };

  describe.each(['reactive', 'model'])('%s', (story) => {
    test('the first values are shown, and what a person does reaches the model', async () => {
      const { page, problems, read } = await open(story);
      const value = async (key: string) => (story === 'model' ? read(key) : ((await read(key)) as unknown[])[0]);
      await expect.poll(() => shown(page)).toEqual(START);
      expect(Object.keys(ACTS)).toEqual(KEYS);
      for (const key of KEYS) {
        const [act, wanted] = ACTS[key]!;
        await act(page);
        await expect.poll(() => value(key), { message: key }).toEqual(wanted);
      }
      const all = Object.fromEntries(KEYS.map((key) => [key, ACTS[key]![1]]));
      expect(await shown(page)).toEqual(all);
      expect(problems).toEqual([]);
      await page.close();
    });

    test('a value written by the model is shown with everything that follows from it', async () => {
      const { page, problems } = await open(story);
      await expect.poll(() => shown(page)).toEqual(START);
      await page.evaluate(`write(${JSON.stringify(WRITTEN)})`);
      await expect.poll(() => shown(page)).toEqual(WRITTEN);
      await expect.poll(() => looks(page)).toEqual(LOOKS);
      await page.evaluate(`write({ photos: [new File(['b'], 'b.txt'), new File(['c'], 'c.txt')] })`);
      await expect.poll(() => page.locator('[data-part="files"] li').allTextContents()).toEqual(['b.txt', 'c.txt']);
      await page.evaluate(`write({ photos: null })`);
      await expect.poll(() => page.locator('[data-part="files"] li').count()).toBe(0);
      expect(problems).toEqual([]);
      await page.close();
    });

    test('the form disables and enables every control', async () => {
      const { page, problems } = await open(story);
      await expect.poll(() => locks(page)).toEqual([false]);
      const disable = (off: boolean) =>
        page.evaluate(story === 'model' ? `disable(${off})` : `form.${off ? 'disable' : 'enable'}()`);
      await disable(true);
      await expect.poll(() => locks(page)).toEqual([true]);
      expect(await page.locator('[data-tk="tags"] [data-part="remove"]').isHidden()).toBe(true);
      await disable(false);
      await expect.poll(() => locks(page)).toEqual([false]);
      expect(problems).toEqual([]);
      await page.close();
    });

    test('a reset button empties the controls and the model alike', async () => {
      const { page, problems, read } = await open(story);
      await expect.poll(() => shown(page)).toEqual(START);
      await page.getByLabel('5 of 5').click();
      await page.getByLabel('From').press('ArrowRight');
      await page.getByRole('button', { name: 'native reset' }).click();
      await expect.poll(async () => ({ ...((await shown(page)) as object), room: 0 })).toEqual({ ...EMPTY, room: 0 });
      for (const key of ['pay', 'stars', 'skills', 'guests', 'volume', 'photos']) {
        const now = await read(key);
        expect(story === 'model' ? now : (now as unknown[])[0]).toBeNull();
      }
      await page.getByLabel('2 of 5').click();
      await expect.poll(async () => JSON.stringify(await read('stars'))).toMatch(/^\[?2/);
      expect(problems).toEqual([]);
      await page.close();
    });
  });

  test('a control is touched when the focus leaves it, not while it moves inside', async () => {
    const { page, problems, read } = await open('reactive');
    const touched = async (key: string) => ((await read(key)) as unknown[])[1];
    const within: Record<string, string> = {
      name: 'Name',
      note: 'Note',
      room: 'Room',
      volume: 'Volume',
      guests: 'Guests',
      seats: 'Seats',
      pay: 'Pay',
      skills: 'Skills',
      query: 'Find',
      stars: 'Taste',
      photos: 'Photos',
    };
    for (const [key, label] of Object.entries(within)) {
      const inputs = field(page, label).locator('input,textarea,select');
      expect(await touched(key), key).toBe(false);
      await inputs.first().focus();
      await inputs.last().focus();
      expect(await touched(key), key).toBe(false);
      await page.getByRole('button', { name: 'send' }).focus();
      await expect.poll(() => touched(key), { message: key }).toBe(true);
      expect(((await read(key)) as unknown[])[2], key).toBe(false);
    }
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a field shows what a validator says for as long as it says it', async () => {
    const { page, problems, read } = await open('reactive');
    const error = (label: string) => field(page, label).locator('[data-part="error"]').textContent();
    const bad = (label: string) => field(page, label).locator('[aria-invalid="true"]').count();
    await page.evaluate(`write({ skills: [], stars: 1, guests: 8, pay: [50, 60] })`);
    expect([await error('Skills'), await error('Taste')]).toEqual(['', '']);
    await page.getByRole('button', { name: 'send' }).click();
    await expect.poll(() => error('Taste')).toBe('min');
    expect(await error('Skills')).toBe('required');
    expect(await error('Guests')).toBe('max');
    expect(await error('Pay')).toBe('low');
    expect(await error('Photos')).toBe('required');
    expect(await error('Name')).toBe('');
    expect([await bad('Taste'), await bad('Skills'), await bad('Guests'), await bad('Pay')]).toEqual([1, 1, 1, 2]);

    const guests = field(page, 'Guests');
    await guests.getByLabel('Decrease').click();
    await expect
      .poll(async () => [((await read('guests')) as unknown[])[0], await error('Guests')])
      .toEqual([7, 'max']);
    await guests.getByRole('spinbutton').fill('5');
    await expect.poll(() => error('Guests')).toBe('');
    expect(await bad('Guests')).toBe(0);

    const name = page.getByLabel('Name');
    await name.fill('');
    await expect.poll(() => error('Name')).toBe('required');
    await name.pressSequentially('A');
    await expect.poll(() => error('Name')).toBe('minlength');
    await name.pressSequentially('l');
    await expect.poll(() => error('Name')).toBe('');

    await name.fill('');
    await expect.poll(() => error('Name')).toBe('required');
    await page.evaluate('form.reset()');
    await expect.poll(() => error('Name')).toBe('');
    expect([await error('Skills'), await error('Taste'), await error('Photos')]).toEqual(['', '', '']);
    expect(await page.locator('[aria-invalid="true"]').count()).toBe(0);
    await page.getByRole('button', { name: 'send' }).click();
    await expect.poll(() => error('Name')).toBe('required');
    expect(problems).toEqual([]);
    await page.close();
  });

  test('tags given faster than the page is drawn are all kept', async () => {
    const { page, problems, read } = await open('alone');
    await page.getByRole('textbox', { name: 'Skills' }).evaluate((el) => {
      const input = el as HTMLInputElement;
      input.focus();
      for (const tag of ['Go', 'Zig', 'Rust']) {
        input.value = tag;
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      }
      input.blur();
    });
    await expect.poll(async () => ((await read()) as unknown[])[2]).toEqual(['Go', 'Zig', 'Rust']);
    expect(await page.locator('[data-tk="tags"] li > span').allTextContents()).toEqual(['Go', 'Zig', 'Rust']);
    expect(problems).toEqual([]);
    await page.close();
  });

  test('a refused change comes back, two controls share a value, and tags are given on blur', async () => {
    const { page, problems, read, log } = await open('alone');
    const ends = () =>
      page.locator('[data-tk="range"] input').evaluateAll((all) => all.map((one) => (one as HTMLInputElement).value));
    await page.getByLabel('To').press('End');
    await expect.poll(ends).toEqual(['10', '50']);
    expect(await log()).toEqual(['pay 10,100']);

    const chosen = (at: number) =>
      page.locator('[data-tk="rating"]').nth(at).locator('input:checked').getAttribute('value');
    await page.getByLabel('4 of 5').first().click();
    await expect.poll(async () => ((await read()) as unknown[])[1]).toBe(4);
    await page.evaluate('stars.setValue(5)');
    await expect.poll(async () => [await chosen(0), await chosen(1)]).toEqual(['5', '5']);

    const skills = page.getByRole('textbox', { name: 'Skills' });
    await skills.fill('Go');
    await skills.press('Enter');
    await skills.fill('Zig');
    expect(((await read()) as unknown[])[2]).toEqual([]);
    await page.getByRole('button', { name: 'after' }).focus();
    await expect.poll(() => read()).toEqual([[10, 50], 5, ['Go', 'Zig'], true]);
    expect((await log()).at(-1)).toBe('skills Go,Zig');

    await page.evaluate(`note.setValue('twelve chars', { emitEvent: false })`);
    await expect.poll(() => page.locator('[data-part="count"]').textContent()).toBe('2 characters too many');

    await page.evaluate('drop()');
    await expect.poll(() => page.locator('[data-tk="rating"]').count()).toBe(1);
    await page.evaluate('stars.setValue(2)');
    await expect.poll(() => chosen(0)).toBe('2');
    expect(problems).toEqual([]);
    await page.close();
  });
});
