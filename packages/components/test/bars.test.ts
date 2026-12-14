import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

const STATIC = `<figure id="f" data-tk="bars" style="width:400px"><figcaption>Steps</figcaption><ul data-part="plot" style="--tk-n:2"><li data-part="bar" data-value="5" style="--tk-to:.5"><span data-part="label">Mon</span> <span data-part="value">5</span></li><li data-part="bar" data-value="10" style="--tk-to:1"><span data-part="label">Tue</span> <span data-part="value">10</span></li></ul></figure>`;
const DATA = `[{label:'Jan',value:1000},{label:'Feb',value:-500},{label:'Mar',value:0},{label:'Apr',value:null},{label:'May',value:2000}]`;
const still = (page: Page) =>
  page.waitForFunction(
    `(() => { const all = [...document.querySelectorAll('[data-part=bar]')].map((e) => e.style.getPropertyValue('--tk-to')).join(); window.same = window.was === all ? (window.same ?? 0) + 1 : 0; window.was = all; return window.same > 3; })()`,
    undefined,
    { polling: 200 },
  );
const heights = `[...document.querySelectorAll('[data-part=bar]')].map((e) => parseFloat(getComputedStyle(e, '::before').height))`;

vi.setConfig({ testTimeout: 30000 });

describe.each(BROWSERS)('bars in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('plain markup is a chart already, the helper reads it and gives it back', async () => {
    const page = await open(browser, STATIC);
    const [half, full] = (await page.evaluate(heights)) as [number, number];
    expect(full / half).toBeCloseTo(2, 1);
    await page.evaluate(`window.before = root.innerHTML; window.chart = UI.bars(f)`);
    expect(
      await page.evaluate(
        `[UI.bars(f) === chart, JSON.stringify(chart.data), document.querySelector('[data-part=plot]').getAttribute('aria-labelledby') === document.querySelector('figcaption').id]`,
      ),
    ).toEqual([true, '[{"label":"Mon","value":5},{"label":"Tue","value":10}]', true]);
    await page.evaluate(`chart.destroy()`);
    expect(await page.evaluate(`root.innerHTML === before`)).toBe(true);
    await page.close();
  });

  test.concurrent('places negative, zero and missing values and names each bar', async () => {
    const page = await open(browser, STATIC);
    await page.evaluate(
      `window.chart = UI.bars(f, { data: ${DATA}, grid: true, format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }, mark: { label: 'Goal', value: 1500 } })`,
    );
    await still(page);
    const got = (await page.evaluate(
      `[...document.querySelectorAll('[data-part=bar]')].map((e) => [e.getAttribute('aria-label'), e.hasAttribute('data-negative'), e.hasAttribute('data-empty')])`,
    )) as unknown[];
    expect(got).toEqual([
      ['Jan: $1,000', false, false],
      ['Feb: -$500', true, false],
      ['Mar: $0', false, false],
      ['Apr: No data', false, true],
      ['May: $2,000', false, false],
    ]);
    const [jan, feb, , , may] = (await page.evaluate(heights)) as number[];
    expect(may! / jan!).toBeCloseTo(2, 1);
    expect(jan! / feb!).toBeCloseTo(2, 1);
    expect(await page.evaluate(`document.querySelector('[data-part=mark]').textContent`)).toBe('Goal $1,500');
    await page.close();
  });

  test.concurrent('grows on a spring, and is still with reduced motion', async () => {
    const page = await open(browser, STATIC);
    await page.evaluate(`window.chart = UI.bars(f, { max: 10 })`);
    await still(page);
    const seen = (await page.evaluate(
      `(async () => { chart.set({ data: [{ label: 'Mon', value: 10 }, { label: 'Tue', value: 2 }] }); const all = []; for (let i = 0; i < 40; i++) { await new Promise(requestAnimationFrame); all.push(+document.querySelector('[data-part=bar]').style.getPropertyValue('--tk-to')); } return all; })()`,
    )) as number[];
    expect(seen.some((v) => v > 0.55 && v < 0.95)).toBe(true);
    await page.close();
    const calm = await open(browser, STATIC, { reducedMotion: 'reduce' });
    expect(
      await calm.evaluate(
        `UI.bars(f, { data: [{ label: 'a', value: 4 }], max: 10 }) && document.querySelector('[data-part=bar]').style.getPropertyValue('--tk-to')`,
      ),
    ).toBe('0.4');
    await calm.close();
  });

  test.concurrent('one tab stop, arrows walk, the exact value shows, Escape hides it', async () => {
    const page = await open(browser, `<button>Before</button>${STATIC}<button>After</button>`);
    await page.evaluate(`window.chart = UI.bars(f, { data: ${DATA}, short: { notation: 'compact' } })`);
    await page.getByText('Before').focus();
    await page.keyboard.press('Tab');
    const here = `(() => { const e = document.activeElement; const v = e.querySelector('[data-part=value]'); return [e.getAttribute('aria-label'), v && v.textContent, v && getComputedStyle(v).opacity]; })()`;
    expect(await page.evaluate(here)).toEqual(['Jan: 1,000', '1,000', '1']);
    await page.keyboard.press('ArrowRight');
    expect(await page.evaluate(here)).toEqual(['Feb: -500', '-500', '1']);
    await page.keyboard.press('End');
    expect(await page.evaluate(here)).toEqual(['May: 2,000', '2,000', '1']);
    await page.keyboard.press('Escape');
    expect(await page.evaluate(here)).toEqual(['May: 2,000', '2,000', '0']);
    await page.evaluate(`chart.set({ data: [{ label: 'Jan', value: 1 }] })`);
    expect(((await page.evaluate(here)) as string[])[0]).toBe('Jan: 1');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(`document.activeElement.textContent`)).toBe('After');
    await page.close();
  });

  test.concurrent('options merge and go back to the markup, extra fields of the data stay', async () => {
    const page = await open(browser, STATIC, { reducedMotion: 'reduce' });
    const look = `[JSON.stringify(chart.data), f.getAttribute('data-look'), document.querySelector('[data-part=bar]').getAttribute('aria-label')]`;
    await page.evaluate(
      `window.chart = UI.bars(f, { data: [{ label: 'Jan', value: 1, date: 'x' }], look: 'rows', format: (v) => v + ' km' })`,
    );
    expect(await page.evaluate(look)).toEqual(['[{"label":"Jan","value":1,"date":"x"}]', 'rows', 'Jan: 1 km']);
    await page.evaluate(`window.data = chart.data; chart.set({ look: undefined })`);
    expect(await page.evaluate(`[chart.data === data, f.hasAttribute('data-look')]`)).toEqual([true, false]);
    await page.evaluate(`chart.set({ data: undefined, format: undefined })`);
    expect(await page.evaluate(look)).toEqual([
      '[{"label":"Mon","value":5},{"label":"Tue","value":10}]',
      null,
      'Mon: 5',
    ]);
    await page.close();
  });

  test.concurrent('bars become buttons with onSelect', async () => {
    const page = await open(browser, STATIC);
    await page.evaluate(
      `window.picked = []; UI.bars(f, { onSelect: (item, i) => { picked.push(item.label + i); UI.bars(f, { highlight: i }); } })`,
    );
    await page.getByRole('button', { name: 'Tue: 10' }).click();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    expect(
      await page.evaluate(`[picked.join(), document.querySelector('[data-hot] [data-part=label]').textContent]`),
    ).toEqual(['Tue1,Mon0', 'Mon']);
    await page.close();
  });

  test.concurrent('showing a long name in rows does not move the bars', async () => {
    const page = await open(browser, STATIC);
    await page.evaluate(
      `UI.bars(f, { look: 'rows', data: [{ label: 'A room name that is far too long for this narrow chart', value: 5 }, { label: 'Hall', value: 2 }] })`,
    );
    await still(page);
    const wide = `getComputedStyle(document.querySelector('[data-part=bar]'), '::before').width`;
    const before = await page.evaluate(wide);
    await page.locator('[data-part=bar]').first().hover();
    expect(await page.evaluate(`document.querySelector('[data-part=bar]').hasAttribute('data-cut')`)).toBe(true);
    expect(await page.evaluate(wide)).toBe(before);
    await page.close();
  });

  test.concurrent('stays in its box in the third column of a multi-column layout', async () => {
    const page = await open(
      browser,
      `<div style="columns:3;column-fill:auto;height:700px"><div style="height:1500px"></div>${STATIC.replace('width:400px', '')}<figure id="g" data-tk="bars" data-look="rows"><figcaption>Rows</figcaption></figure></div>`,
    );
    await page.evaluate(
      `UI.bars(f, { labels: 'all' }); UI.bars(g, { data: [{ label: 'Hall', value: 4 }, { label: 'Kitchen', value: 9 }] })`,
    );
    await still(page);
    const seen = (await page.evaluate(
      `[f, g].map((e) => { const box = e.getBoundingClientRect(); const nodes = [...e.querySelectorAll('[data-part]')].map((n) => n.getBoundingClientRect()); const value = e.querySelector('[data-part=value]').getBoundingClientRect(); return { column: box.left > innerWidth / 2, out: nodes.filter((b) => b.top < box.top - 1 || b.bottom > box.bottom + 1 || b.left < box.left - 4 || b.right > box.right + 4).length, x: value.left + scrollX, y: value.top + scrollY, box: [box.left, box.top, box.width, box.height] }; })`,
    )) as { column: boolean; out: number; box: [number, number, number, number] }[];
    expect(seen.map(({ column, out }) => [column, out])).toEqual([
      [true, 0],
      [true, 0],
    ]);
    const shot = (await page.screenshot({ fullPage: true })).toString('base64');
    const drawn = await page.evaluate(`(async () => {
      const image = new Image(); image.src = 'data:image/png;base64,${shot}'; await image.decode();
      const c = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }).getContext('2d'); c.drawImage(image, 0, 0);
      const at = (x, y) => [...c.getImageData(Math.round(x), Math.round(y), 1, 1).data].join();
      const box = f.getBoundingClientRect(); const bars = f.querySelectorAll('[data-part=bar]'); const last = bars[1].getBoundingClientRect(); const label = bars[1].querySelector('[data-part=label]').getBoundingClientRect();
      const row = g.querySelectorAll('[data-part=bar]')[1].getBoundingClientRect(); const name = g.querySelectorAll('[data-part=label]')[1].getBoundingClientRect();
      return [at(last.left + last.width / 2, label.top - 20) !== at(box.left - 6, label.top - 20), at(name.right + 22, row.top + row.height / 2) !== at(box.left - 6, row.top)];
    })()`);
    expect(drawn).toEqual([true, true]);
    await page.close();
  });

  test.concurrent('fills a tile and keeps every label and value inside it', async () => {
    const page = await open(
      browser,
      `<div style="position:relative;width:260px;height:220px;display:flex;flex-direction:column" id="t"><figure data-tk="bars" id="f"><figcaption>Days</figcaption></figure></div>`,
    );
    await page.evaluate(
      `UI.bars(f, { data: Array.from({ length: 24 }, (_, i) => ({ label: 'Day ' + (i + 1), value: 1000 + i * 37 })), highlight: 'last' })`,
    );
    await still(page);
    const out = await page.evaluate(
      `(() => { const box = t.getBoundingClientRect(); const shown = [...f.querySelectorAll('[data-part=bar]:not([data-skip]) [data-part=label],[data-key] [data-part=value]')].map((e) => e.getBoundingClientRect()); return [Math.round(f.getBoundingClientRect().height), shown.length > 3, shown.filter((b) => b.left < box.left - 3 || b.right > box.right + 3 || b.top < box.top || b.bottom > box.bottom + 1).length]; })()`,
    );
    expect(out).toEqual([220, true, 0]);
    await page.close();
  });
});
