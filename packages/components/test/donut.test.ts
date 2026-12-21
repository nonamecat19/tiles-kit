import { afterAll, beforeAll, describe, expect, expectTypeOf, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { donut, donutView } from '../src/index';
import type { Donut } from '../src/index';
import { BROWSERS, launch, open } from './browser.helpers';

const FIGURE = `<figure id="f" data-tk="donut" style="width:560px"><figcaption>Spending</figcaption></figure>`;
const STATIC = `<figure id="f" data-tk="donut" data-legend="off"><figcaption>Spending</figcaption><div data-part="plot"><div data-part="disc"><div data-part="center"><span data-part="value">10</span></div></div><ul data-part="legend"><li data-part="item" data-value="6"><span data-part="swatch" data-tone="b"></span><span data-part="label">Rent</span> <span data-part="value">6</span></li><li data-part="item" data-value="4"><span data-part="swatch"></span><span data-part="label">Food</span></li></ul></div></figure>`;
const DATA = `[{label:'Rent',value:600},{label:'Food',value:300},{label:'Fun',value:100}]`;
const names = `[...document.querySelectorAll('[data-part=item]')].map((e) => (e.querySelector('button') ?? e).getAttribute('aria-label'))`;
const spot = (turn: number, reach = 0.38) =>
  `(() => { const b = document.querySelector('[data-part=disc]').getBoundingClientRect(); const a = ${turn} * Math.PI * 2; return [b.left + b.width * (.5 + ${reach} * Math.sin(a)), b.top + b.height * (.5 - ${reach} * Math.cos(a))]; })()`;

vi.setConfig({ testTimeout: 30000 });

describe('donutView', () => {
  const values = (...all: (number | null)[]) => all.map((value, i) => ({ label: `${i}`, value }));

  test('gives no arc to negative, zero and missing values', () => {
    const { total, rows } = donutView({ data: values(3, -5, null, NaN, 0, 1, Infinity), locale: 'en' });
    expect(total).toBe(4);
    expect(rows.map(({ edge }) => edge !== '')).toEqual([true, false, false, false, false, true, false]);
    expect(rows.map(({ name }) => name)).toEqual([
      '0: 3, 75%',
      '1: -5',
      '2: No data',
      '3: No data',
      '4: 0, 0%',
      '5: 1, 25%',
      '6: No data',
    ]);
    expect(rows.at(-1)!.to).toBeCloseTo(1, 9);
  });

  test('one item is the whole circle, an empty total draws nothing', () => {
    const [one] = donutView({ data: values(7) }).rows;
    expect([one!.from, one!.to]).toEqual([0, 1]);
    for (const data of [[], values(0, null, -4)]) {
      const view = donutView({ data });
      expect([view.total, view.rows.filter(({ edge }) => edge).length]).toEqual([0, 0]);
    }
  });

  test('a tiny part stays visible and its percent is honest', () => {
    const { rows } = donutView({ data: values(99999, 1), locale: 'en' });
    expect(rows.map(({ percent }) => percent)).toEqual(['>99%', '<1%']);
    expect(rows[1]!.to - rows[1]!.from).toBeCloseTo(0.01, 6);
    expect(rows[1]!.edge).toMatch(/^polygon/);
  });

  test('huge values and a huge count keep finite shapes', () => {
    const huge = donutView({ data: values(Number.MAX_VALUE, Number.MAX_VALUE) }).rows;
    expect(huge.map(({ to }) => to)).toEqual([0.5, 1]);
    const many = donutView({ data: values(...Array.from({ length: 200 }, (_, i) => i + 1)) }).rows;
    expect(many.at(-1)!.to).toBeCloseTo(1, 6);
    expect(many.some(({ fill, edge }) => /NaN|Infinity/.test(fill + edge))).toBe(false);
  });

  test('neighbours never share a pattern, the first eight keep theirs', () => {
    for (let count = 2; count < 40; count++) {
      const slots = donutView({ data: values(...Array.from({ length: count }, () => 1)) }).rows.map(({ slot }) => slot);
      expect(slots.filter((slot, i) => slot === slots[(i + 1) % count])).toEqual([]);
    }
    const gone = donutView({ data: values(1, 0, 0, 0, 0, 0, 0, 0, 1) }).rows;
    expect(gone[0]!.slot).not.toBe(gone[8]!.slot);
    expect(donutView({ data: values(1, 0, 1, 1) }).rows.map(({ slot }) => slot)).toEqual([1, 2, 3, 4]);
  });

  test('types keep the own fields of an item', () => {
    expectTypeOf(donut<{ label: string; value: number; id: string }>).returns.toEqualTypeOf<
      Donut<{ label: string; value: number; id: string }>
    >();
  });
});

describe.each(BROWSERS)('donut in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('reads the markup and gives it back', async () => {
    const page = await open(browser, STATIC, { reducedMotion: 'reduce' });
    await page.evaluate(`window.before = root.innerHTML; window.chart = UI.donut(f)`);
    expect(await page.evaluate(`[UI.donut(f) === chart, JSON.stringify(chart.data)]`)).toEqual([
      true,
      '[{"label":"Rent","value":6,"tone":"b"},{"label":"Food","value":4}]',
    ]);
    const look = `[f.getAttribute('data-look'), f.getAttribute('data-legend'), document.querySelector('[data-part=center]')?.textContent, ${names}.join()]`;
    const plain = await page.evaluate(look);
    expect(plain).toEqual([null, 'off', '10', 'Rent: 6, 60%,Food: 4, 40%']);
    await page.evaluate(
      `chart.set({ data: ${DATA}, look: 'pie', legend: true, center: { value: 'x' }, format: (v) => v + ' km' })`,
    );
    expect(await page.evaluate(look)).toEqual([
      'pie',
      null,
      undefined,
      'Rent: 600 km, 60%,Food: 300 km, 30%,Fun: 100 km, 10%',
    ]);
    await page.evaluate(
      `chart.set({ data: undefined, look: undefined, legend: undefined, center: undefined, format: undefined })`,
    );
    expect(await page.evaluate(look)).toEqual(plain);
    await page.evaluate(`chart.destroy(); chart.destroy()`);
    expect(await page.evaluate(`root.innerHTML === before`)).toBe(true);
    await page.close();
  });

  test.concurrent('the arcs cover their shares, a pie also covers the middle', async () => {
    const page = await open(browser, FIGURE, { reducedMotion: 'reduce' });
    await page.evaluate(`window.chart = UI.donut(f, { data: ${DATA} })`);
    const hit = `(turn, reach) => { const a = turn * Math.PI * 2; const p = [.5 + reach * Math.sin(a), .5 - reach * Math.cos(a)]; return [...document.querySelectorAll('[data-part=arc]')].map((arc) => { const pts = [...arc.style.getPropertyValue('--tk-fill').matchAll(/([\\d.-]+)% ([\\d.-]+)%/g)].map((m) => [m[1] / 100, m[2] / 100]); let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if (pts[i][1] > p[1] !== pts[j][1] > p[1] && p[0] < ((pts[j][0] - pts[i][0]) * (p[1] - pts[i][1])) / (pts[j][1] - pts[i][1]) + pts[i][0]) on = !on; return +on; }).join(''); }`;
    const probe = `[[.3, .38], [.58, .38], [.62, .38], [.88, .38], [.95, .38], [.6, .38], [.3, .2]].map(([t, r]) => (${hit})(t, r))`;
    expect(await page.evaluate(probe)).toEqual(['100', '100', '010', '010', '001', '000', '000']);
    await page.evaluate(`chart.set({ look: 'pie' })`);
    expect(await page.evaluate(probe)).toEqual(['100', '100', '010', '010', '001', '000', '100']);
    await page.close();
  });

  test.concurrent('an empty total shows the empty text in place of the middle', async () => {
    const page = await open(browser, FIGURE);
    await page.evaluate(
      `window.chart = UI.donut(f, { data: [{ label: 'a', value: 0 }, { label: 'b', value: null }], center: { value: '0' }, empty: 'Nothing yet' })`,
    );
    const state = `[document.querySelector('[data-part=disc]').innerText.trim(), document.querySelector('[data-part=disc]').hasAttribute('data-empty'), document.querySelector('[data-part=legend]').checkVisibility(), ${names}.join()]`;
    expect(await page.evaluate(state)).toEqual(['Nothing yet', true, true, 'a: 0,b: Nothing yet']);
    await page.evaluate(`chart.set({ data: [] })`);
    expect(await page.evaluate(state)).toEqual(['Nothing yet', true, false, '']);
    await page.evaluate(`chart.set({ data: ${DATA} })`);
    expect(((await page.evaluate(state)) as unknown[]).slice(0, 3)).toEqual(['0', false, true]);
    await page.close();
  });

  test.concurrent('grows on a spring, and is still with reduced motion', async () => {
    const shape = `document.querySelector('[data-part=arc]').style.getPropertyValue('--tk-edge')`;
    const page = await open(browser, FIGURE);
    const seen = (await page.evaluate(
      `(async () => { UI.donut(f, { data: ${DATA} }); const all = new Set(); for (let i = 0; i < 30; i++) { await new Promise(requestAnimationFrame); all.add(${shape}); } return all.size; })()`,
    )) as number;
    expect(seen).toBeGreaterThan(5);
    await page.waitForFunction(
      `[...document.querySelectorAll('[data-part=arc]')].map((e) => e.style.getPropertyValue('--tk-edge')).join() === UI.donutView({ data: ${DATA} }).rows.map((r) => r.edge).join()`,
    );
    await page.close();
    const calm = await open(browser, FIGURE, { reducedMotion: 'reduce' });
    expect(
      await calm.evaluate(
        `(async () => { UI.donut(f, { data: ${DATA} }); const first = ${shape}; for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame); return first === ${shape} && first === UI.donutView({ data: ${DATA} }).rows[0].edge; })()`,
      ),
    ).toBe(true);
    await calm.close();
  });

  test.concurrent('the legend is plain text until something can be picked', async () => {
    const page = await open(browser, `<button>Before</button>${FIGURE}<button>After</button>`);
    await page.evaluate(`window.chart = UI.donut(f, { data: ${DATA}, selected: 1 })`);
    await page.getByText('Before').focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(`document.activeElement.textContent`)).toBe('After');
    expect(await page.evaluate(`document.querySelector('[aria-current]').getAttribute('aria-label')`)).toBe(
      'Food: 300, 30%',
    );
    expect(await page.getByRole('list', { name: 'Spending' }).count()).toBe(1);
    expect(await page.locator('[data-part=tip]').isVisible()).toBe(false);
    await page.close();
  });

  test.concurrent('picks with the keyboard, the legend and the arc', async () => {
    const page = await open(browser, `<button>Before</button>${FIGURE}`, { reducedMotion: 'reduce' });
    await page.evaluate(
      `window.picked = []; UI.donut(f, { data: ${DATA}, selected: null, onSelect: (item, i) => { picked.push(item.label + i); UI.donut(f, { selected: i }); } })`,
    );
    await page.getByText('Before').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    const on = `[...document.querySelectorAll('[aria-pressed=true]')].map((e) => e.getAttribute('aria-label')).join()`;
    expect([await page.evaluate(on), await page.evaluate(`document.activeElement.getAttribute('aria-label')`)]).toEqual(
      ['Food: 300, 30%', 'Food: 300, 30%'],
    );
    expect(await page.evaluate(`getComputedStyle(document.activeElement).outlineWidth`)).toBe('3px');
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    await page.getByRole('button', { name: 'Rent: 600, 60%' }).click();
    const [x, y] = (await page.evaluate(spot(0.75))) as [number, number];
    await page.mouse.click(x, y);
    const [cx, cy] = (await page.evaluate(spot(0, 0))) as [number, number];
    await page.mouse.click(cx, cy);
    expect(await page.evaluate(`picked.join()`)).toBe('Food1,Fun2,Rent0,Food1');
    await page.close();
  });

  test.concurrent('without the legend one tab stop shows the exact value, Escape hides it', async () => {
    const page = await open(browser, `<button>Before</button>${FIGURE}<button>After</button>`);
    await page.evaluate(`UI.donut(f, { data: ${DATA}, legend: false })`);
    const tip = page.locator('[data-part=tip]');
    await page.getByText('Before').focus();
    await page.keyboard.press('Tab');
    expect(await tip.innerText()).toBe('Rent 600 · 60%');
    await page.keyboard.press('ArrowRight');
    expect(await tip.innerText()).toBe('Food 300 · 30%');
    await page.keyboard.press('Escape');
    expect(await tip.isVisible()).toBe(false);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(`document.activeElement.textContent`)).toBe('After');
    const [x, y] = (await page.evaluate(spot(0.95))) as [number, number];
    await page.mouse.move(x, y);
    expect(await tip.innerText()).toBe('Fun 100 · 10%');
    await page.mouse.move(2, 2);
    expect(await tip.isVisible()).toBe(false);
    await page.close();
  });

  test.concurrent('right to left mirrors the layout and the arrows', async () => {
    const page = await open(browser, `<div dir="rtl">${FIGURE}</div>`);
    await page.evaluate(`UI.donut(f, { data: ${DATA}, onSelect() {} })`);
    expect(
      await page.evaluate(
        `document.querySelector('[data-part=disc]').getBoundingClientRect().left > document.querySelector('[data-part=legend]').getBoundingClientRect().right`,
      ),
    ).toBe(true);
    await page.locator('[data-part=hit]').first().focus();
    await page.keyboard.press('ArrowLeft');
    expect(await page.evaluate(`document.activeElement.getAttribute('aria-label')`)).toBe('Food: 300, 30%');
    await page.close();
  });

  test.concurrent('focus stays in the chart when its item goes away', async () => {
    const page = await open(browser, FIGURE);
    await page.evaluate(`window.chart = UI.donut(f, { data: ${DATA}, onSelect() {} })`);
    await page.locator('[data-part=hit]').last().focus();
    await page.evaluate(`chart.set({ data: [{ label: 'Rent', value: 1 }] })`);
    expect(await page.evaluate(`document.activeElement.getAttribute('aria-label')`)).toBe('Rent: 1, 100%');
    await page.evaluate(`chart.set({ onSelect: undefined, legend: false })`);
    expect(await page.evaluate(`document.activeElement.localName`)).toBe('li');
    await page.close();
  });

  test.concurrent('fits a tile: the legend goes when there is no room and comes back', async () => {
    const page = await open(
      browser,
      `<div id="t" style="width:460px;height:240px"><div data-fill style="height:100%">${FIGURE.replace(' style="width:560px"', '')}</div></div>`,
      { reducedMotion: 'reduce' },
    );
    await page.evaluate(
      `UI.donut(f, { data: Array.from({ length: 5 }, (_, i) => ({ label: 'Item ' + i, value: i + 1 })) })`,
    );
    const state = `(() => { const box = t.getBoundingClientRect(); const d = document.querySelector('[data-part=disc]').getBoundingClientRect(); return [document.querySelector('[data-part=plot]').hasAttribute('data-tight'), d.top >= box.top && d.bottom <= box.bottom + 1 && d.left >= box.left && d.right <= box.right, d.width > 60]; })()`;
    expect(await page.evaluate(state)).toEqual([false, true, true]);
    await page.evaluate(`t.style.cssText = 'width:200px;height:180px'`);
    await page.waitForFunction(`${state}.join() === 'true,true,true'`);
    expect(await page.evaluate(`document.querySelector('[data-part=item]').tabIndex`)).toBe(0);
    await page.evaluate(`t.style.cssText = 'width:460px;height:240px'`);
    await page.waitForFunction(`${state}.join() === 'false,true,true'`);
    await page.close();
  });

  test.concurrent('mount makes it, a failing format leaves the markup alone', async () => {
    const page = await open(browser, STATIC);
    expect(
      await page.evaluate(
        `(() => { const before = root.innerHTML; const out = []; try { UI.donut(f, { format() { throw new Error('mine'); } }); } catch (e) { out.push(e.message, root.innerHTML === before); } const m = UI.mount(document, { donut: { look: 'pie' } }); out.push(f.dataset.look); m.destroy(); out.push(root.innerHTML === before); return out; })()`,
      ),
    ).toEqual(['mine', true, 'pie', true]);
    await page.close();
  });
});
