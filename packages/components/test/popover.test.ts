import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

vi.setConfig({ testTimeout: 20000 });
const HTML = `<div style="padding:200px"><button id="t" data-tk="button" popovertarget="p">Filter</button>
  <div id="p" data-tk="popover" data-tone="c" popover><div data-part="panel"><h2 data-part="title">Filters</h2><input id="i" aria-label="Room"><button id="x" popovertarget="p" popovertargetaction="hide">Done</button></div></div><button id="after">After</button></div>`;

describe.each(BROWSERS)('popover in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('the button opens a named group, Tab enters it, Escape gives focus back', async () => {
    const page = await open(browser, HTML);
    await page.evaluate(`window.p = UI.popover('#p')`);
    await page.locator('#t').focus();
    await page.keyboard.press('Enter');
    await page.getByRole('group', { name: 'Filters' }).waitFor();
    expect(await page.locator('#t').getAttribute('aria-expanded')).toBe('true');
    expect(await page.evaluate('document.activeElement.id')).toBe('t');
    await page.keyboard.press('Tab');
    expect(await page.evaluate('document.activeElement.id')).toBe('i');
    await page.keyboard.press('Escape');
    expect(await page.evaluate('[document.activeElement.id, p.isOpen]')).toEqual(['t', false]);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    expect(await page.evaluate('[document.activeElement.id, p.isOpen]')).toEqual(['t', false]);
    await page.keyboard.press('Enter');
    await page.locator('#x').click();
    await page.waitForFunction(`document.activeElement.id === 't' && !p.isOpen`);
    await page.close();
  });

  test.concurrent.each(['ltr', 'rtl'])('it takes the wanted side and edge in %s', async (dir) => {
    const page = await open(browser, HTML.replace('<div ', `<div dir="${dir}" `));
    await page.evaluate(`window.p = UI.popover('#p')`);
    const t = (await page.locator('#t').boundingBox())!;
    const place = async (side: string, align: string) => {
      await page.evaluate(
        `p.close(); Object.assign(p.element.dataset, { side: '${side}', align: '${align}' }); p.open()`,
      );
      return (await page.locator('#p').boundingBox())!;
    };
    const start = await place('bottom', 'start');
    const end = await place('top', 'end');
    const [near, far] = dir === 'ltr' ? [start, end] : [end, start];
    expect(Math.abs(near.x - t.x)).toBeLessThan(1);
    if (dir === 'rtl') expect(Math.abs(far.x + far.width - t.x - t.width)).toBeLessThan(1);
    expect(Math.abs(start.y - t.y - t.height - 8)).toBeLessThan(1);
    expect(Math.abs(t.y - end.y - end.height - 8)).toBeLessThan(1);
    const beside = await place('end', 'center');
    const gap = dir === 'ltr' ? beside.x - t.x - t.width : t.x - beside.x - beside.width;
    expect(Math.abs(gap - 8)).toBeLessThan(1);
    expect(Math.abs(beside.y + beside.height / 2 - t.y - t.height / 2)).toBeLessThan(1.5);
    await page.close();
  });

  test.concurrent('it follows the button and closes when the button leaves the screen', async () => {
    const page = await open(browser, `${HTML}<div style="height:3000px"></div>`);
    await page.evaluate(`window.p = UI.popover('#p'); p.open()`);
    await page.evaluate('scrollTo(0, 100)');
    await page.waitForFunction(
      `Math.abs(p.element.getBoundingClientRect().top - document.getElementById('t').getBoundingClientRect().bottom - 8) < 1`,
    );
    await page.evaluate('scrollTo(0, 1500)');
    await page.waitForFunction('!p.isOpen');
    await page.close();
  });

  test.concurrent('a menu inside it closes first', async () => {
    const page = await open(
      browser,
      HTML.replace(
        '<input ',
        '<button id="mt" popovertarget="m">More</button><div id="m" data-tk="menu" popover><div data-part="panel"><button data-part="item">One</button></div></div><input ',
      ),
    );
    await page.evaluate(`UI.mount(); window.p = UI.popover('#p'); window.m = UI.menu('#m')`);
    await page.locator('#t').click();
    await page.locator('#mt').click();
    await page.keyboard.press('Escape');
    expect(await page.evaluate('[p.isOpen, m.isOpen, document.activeElement.id]')).toEqual([true, false, 'mt']);
    await page.keyboard.press('Escape');
    expect(await page.evaluate('[p.isOpen, document.activeElement.id]')).toEqual([false, 't']);
    await page.close();
  });

  test.concurrent('destroy restores the markup', async () => {
    const page = await open(browser, HTML);
    expect(
      await page.evaluate(
        `(() => { const root = document.getElementById('root'), before = root.innerHTML; const p = UI.popover('#p'); p.open(); p.destroy(); return root.innerHTML === before; })()`,
      ),
    ).toBe(true);
    await page.close();
  });
});
