import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

const row = (name: string) => `<span data-part="body"><span data-part="name">${name}</span></span>`;
const HTML = `<ul id="u" role="list" data-tk="list"><li><a href="#x" data-part="row" aria-current="page">${row('Kitchen')}</a><button data-tk="button" data-look="plain" data-scale="s">More</button></li><li><button data-part="row">${row('Hall')}</button></li><li><label data-part="row"><input type="checkbox" data-tk="checkbox">${row('Buy grout')}</label></li></ul>
<ul id="none" data-tk="list"></ul><p id="empty" data-part="empty">Nothing here</p>
<ol data-tk="list" data-tone="c" id="o" start="3"><li data-part="row">${row('One')}</li><li data-part="row">${row('Two')}</li></ol>
<div style="width:200px"><ul data-tk="list" data-truncate id="cut"><li data-part="row">${row('A very long name that does not fit into the row')}</li></ul><ul data-tk="list" id="wrap"><li data-part="row">${row('A very long name that does not fit into the row')}</li></ul></div>`;

vi.setConfig({ testTimeout: 30000 });

describe.each(BROWSERS)('list in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('rows are full targets, ticks strike the name, empty lists show their text', async () => {
    const page = await open(browser, HTML);
    const line = `getComputedStyle(document.querySelector('#u label [data-part=name]')).textDecorationLine`;
    expect(await page.evaluate(line)).toBe('none');
    const box = (await page.locator('#u label').boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    await page.mouse.click(box.x + box.width - 5, box.y + box.height / 2);
    expect(await page.evaluate(line)).toBe('line-through');
    expect(await page.evaluate(`[getComputedStyle(none).display, getComputedStyle(empty).display]`)).toEqual([
      'none',
      'block',
    ]);
    await page.evaluate(`none.innerHTML = '<li data-part="row">x</li>'`);
    expect(await page.evaluate(`[getComputedStyle(none).display, getComputedStyle(empty).display]`)).toEqual([
      'grid',
      'none',
    ]);
    await page.close();
  });

  test.concurrent('outer corners share a center with the container', async () => {
    const page = await open(browser, HTML);
    const radii = (await page.evaluate(
      `(() => { const r = (e, c) => parseFloat(getComputedStyle(e)['border' + c + 'Radius']); return [r(o, 'TopLeft'), parseFloat(getComputedStyle(o).paddingTop), r(o.children[0], 'TopLeft'), r(o.children[1], 'BottomRight'), r(o.children[0], 'BottomLeft')]; })()`,
    )) as number[];
    expect(radii[2]).toBe(radii[0]! - radii[1]!);
    expect(radii[3]).toBe(radii[2]);
    expect(radii[4]).toBe(0);
    await page.close();
  });

  test.concurrent('long names wrap, or stay on one line with data-truncate', async () => {
    const page = await open(browser, HTML);
    const [cut, wrap] = (await page.evaluate(`[cut.offsetHeight, wrap.offsetHeight]`)) as [number, number];
    expect(cut).toBe(44);
    expect(wrap).toBeGreaterThan(50);
    await page.close();
  });
});
