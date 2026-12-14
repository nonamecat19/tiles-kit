import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser, Page } from 'playwright-core';
import { BROWSERS, launch, open } from './browser.helpers';

const HTML = `<button id="go" data-tk="button" commandfor="d" command="show-modal">Open</button>
<dialog id="d" data-tk="dialog" data-tone="c"><form method="dialog" data-part="panel"><h2 data-part="title">Delete the wall?</h2><p data-part="text">Text</p>
<div data-part="actions"><button data-tk="button" data-look="line" value="no">Cancel</button><button data-tk="button" value="yes">Delete</button></div></form></dialog>`;
const start = (page: Page) =>
  page.evaluate(
    `window.d = document.getElementById('d'); window.before = d.outerHTML; window.answers = []; d.addEventListener('close', () => answers.push(d.returnValue)); window.api = UI.dialog(d)`,
  );
const still = (page: Page) => page.waitForFunction(`!d.hasAttribute('data-moving')`);

describe.each(BROWSERS)('dialog in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test.concurrent('grows out of the button, takes focus, gives it back with the answer', async () => {
    const page = await open(browser, HTML);
    await start(page);
    const button = (await page.locator('#go').boundingBox())!;
    const first = (await page.evaluate(
      `(() => { document.getElementById('go').click(); return new Promise((r) => { const look = () => d.open ? r((d.getAnimations()[0].pause(), d.getAnimations()[0].currentTime = 0, d.getBoundingClientRect().toJSON())) : requestAnimationFrame(look); look(); }); })()`,
    )) as { x: number; width: number };
    expect(Math.abs(first.x - button.x)).toBeLessThan(1);
    expect(Math.abs(first.width - button.width)).toBeLessThan(1);
    await page.evaluate(`void d.getAnimations()[0].play()`);
    await still(page);
    const box = (await page.locator('#d').boundingBox())!;
    expect(box.width).toBe(480);
    expect(Math.abs(box.x + box.width / 2 - 450)).toBeLessThanOrEqual(8);
    expect(
      await page.evaluate(
        `[d.matches(':modal'), d.contains(document.activeElement), document.getElementById(d.getAttribute('aria-labelledby')).textContent]`,
      ),
    ).toEqual([true, true, 'Delete the wall?']);
    await page.getByText('Delete', { exact: true }).click();
    await page.waitForFunction(`answers.length === 1`);
    expect(await page.evaluate(`[answers[0], document.activeElement.id, d.getAttribute('style')]`)).toEqual([
      'yes',
      'go',
      null,
    ]);
    await page.close();
  });

  test.concurrent('Escape and a press outside close it, a press inside does not', async () => {
    const page = await open(browser, HTML);
    await start(page);
    for (const leave of [() => page.keyboard.press('Escape'), () => page.mouse.click(5, 780)]) {
      await page.evaluate(`api.open()`);
      await still(page);
      await page.locator('#d h2').click();
      expect(await page.evaluate('api.isOpen')).toBe(true);
      await leave();
      await page.waitForFunction('!d.open');
    }
    await page.close();
  });

  test.concurrent('Tab stays inside', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.evaluate(`api.open()`);
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      expect(
        await page.evaluate(`document.activeElement === document.body || d.contains(document.activeElement)`),
      ).toBe(true);
    }
    await page.close();
  });

  test.concurrent('reopening while it closes keeps it open', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.evaluate(`api.open(); api.close(); api.open()`);
    await still(page);
    expect(await page.evaluate(`[d.open, api.isOpen, d.hasAttribute('data-closing')]`)).toEqual([true, true, false]);
    await page.close();
  });

  test.concurrent('reduced motion opens and closes at once', async () => {
    const page = await open(browser, HTML, { reducedMotion: 'reduce' });
    await start(page);
    expect(
      await page.evaluate(
        `(() => { api.open(); const a = [d.open, d.getAnimations().length]; api.close('x'); return [...a, d.open, d.returnValue]; })()`,
      ),
    ).toEqual([true, 0, false, 'x']);
    await page.close();
  });

  test.concurrent('long content scrolls inside a phone screen, destroy restores the markup', async () => {
    const page = await open(browser, HTML.replace('Text</p>', `${'Long text. '.repeat(400)}</p>`), {
      width: 390,
      reducedMotion: 'reduce',
    });
    await start(page);
    await page.evaluate(`api.open()`);
    const box = (await page.locator('#d').boundingBox())!;
    expect([box.x, box.y, box.width, box.height]).toEqual([16, 16, 358, 768]);
    expect(
      await page.evaluate(`(() => { const p = d.firstElementChild; return p.scrollHeight > p.clientHeight; })()`),
    ).toBe(true);
    await page.evaluate(`api.destroy()`);
    expect(await page.evaluate(`d.outerHTML === before`)).toBe(true);
    await page.close();
  });

  test.concurrent('a dismissal never repeats an earlier answer', async () => {
    const page = await open(browser, HTML, { reducedMotion: 'reduce' });
    await start(page);
    await page.locator('#go').click();
    await page.getByText('Delete', { exact: true }).click();
    await page.waitForFunction(`answers.length === 1`);
    await page.locator('#go').click();
    await page.keyboard.press('Escape');
    await page.waitForFunction(`answers.length === 2`);
    expect(await page.evaluate(`answers`)).toEqual(['yes', '']);
    await page.close();
  });

  test.concurrent('ask() gives the answer, nothing after a dismissal, and nothing after destroy', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.evaluate(`window.said = []; window.ask = () => void api.ask(go).then((v) => said.push(v)); ask()`);
    await still(page);
    await page.getByText('Delete', { exact: true }).click();
    await page.waitForFunction(`said.length === 1`);
    expect(await page.evaluate(`[said[0], document.activeElement.id]`)).toEqual(['yes', 'go']);
    await page.evaluate(`ask(); ask()`);
    await still(page);
    await page.keyboard.press('Escape');
    await page.waitForFunction(`said.length === 3`);
    await page.evaluate(`ask(); void api.close('late'); ask()`);
    await still(page);
    expect(await page.evaluate(`[said.length, d.open]`)).toEqual([3, true]);
    await page.evaluate(`d.close('native'); ask()`);
    await page.waitForFunction(`said.length === 5`);
    await page.evaluate(`api.destroy(); ask()`);
    await page.waitForFunction(`said.length === 7`);
    expect(await page.evaluate(`said`)).toEqual(['yes', '', '', 'native', 'native', '', '']);
    await page.close();
  });

  test.concurrent('dismiss can change while it is open', async () => {
    const page = await open(browser, HTML, { reducedMotion: 'reduce' });
    await start(page);
    await page.evaluate(`api.open(); api.set({ dismiss: false })`);
    await page.mouse.click(5, 780);
    expect(await page.evaluate('api.isOpen')).toBe(true);
    await page.evaluate(`api.set({ dismiss: undefined })`);
    await page.mouse.click(5, 780);
    expect(await page.evaluate('api.isOpen')).toBe(false);
    await page.close();
  });

  const LOOK = `window.look = () => { const box = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; }; const css = getComputedStyle(d); return { box: box(d), panel: box(d.firstElementChild), title: box(d.querySelector('h2')), see: +getComputedStyle(d.firstElementChild).opacity, veil: +getComputedStyle(d, '::backdrop').opacity, skin: +css.getPropertyValue('--_skin'), opener: +getComputedStyle(go).opacity }; }; window.go = document.getElementById('go'); window.hold = () => { window.all = d.getAnimations({ subtree: true }); for (const a of all) a.pause(); return Math.max(...all.map((a) => a.effect.getComputedTiming().endTime)); }; window.seek = (t) => { for (const a of all) a.currentTime = t; return look(); };`;
  type Look = {
    box: number[];
    panel: number[];
    title: number[];
    see: number;
    veil: number;
    skin: number;
    opener: number;
  };
  const apart = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));

  test.concurrent.each(['masonry', 'device', 'paper', 'silicone'])(
    '%s: the motion starts as the button, ends as the resting dialog and never cuts the content',
    async (theme) => {
      for (const body of ['Text</p>', `${'Long text. '.repeat(400)}</p>`]) {
        const page = await open(browser, HTML.replace('Text</p>', body), { theme });
        await start(page);
        await page.evaluate(LOOK);
        const button = (await page.evaluate(
          `(() => { const b = go.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()`,
        )) as number[];
        const end = (await page.evaluate(`(api.open(go), hold())`)) as number;
        const looks = [] as Look[];
        for (let i = 0; i <= 24; i++) looks.push((await page.evaluate(`seek(${(end * i) / 24})`)) as Look);
        expect(apart(looks[0]!.box, button)).toBeLessThan(0.1);
        expect([looks[0]!.skin, looks[0]!.see, looks[0]!.veil, looks[0]!.opener]).toEqual([0, 0, 0, 0]);
        await page.evaluate(`all.forEach((a) => a.finish())`);
        await still(page);
        const rest = (await page.evaluate(`look()`)) as Look;
        expect(apart(looks.at(-1)!.box, rest.box)).toBeLessThan(0.1);
        expect(apart(looks.at(-1)!.title, rest.title)).toBeLessThan(0.1);
        expect([rest.see, rest.veil, looks.at(-1)!.see, looks.at(-1)!.veil]).toEqual([1, 1, 1, 1]);
        expect(await page.evaluate(`d.querySelector('[data-part="ghost"]')`)).toBe(null);
        for (const now of looks.filter((l) => l.see > 0)) {
          const [x, y, w, h] = now.box as [number, number, number, number];
          const [px, py, pw, ph] = now.panel as [number, number, number, number];
          expect(Math.max(x - px, y - py, px + pw - x - w, py + ph - y - h)).toBeLessThan(8);
          expect(Math.abs(now.title[2]! / pw - rest.title[2]! / rest.panel[2]!)).toBeLessThan(0.01);
        }
        await page.close();
      }
    },
  );

  test.concurrent('no frame after closing shows the dialog or hides the button', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.evaluate(LOOK);
    await page.evaluate(`api.open(go)`);
    await still(page);
    const frames = (await page.evaluate(`new Promise((done) => {
      const seen = []; let after = 0;
      const step = () => { seen.push([d.open, d.hasAttribute('data-moving'), d.querySelector('[data-part="ghost"]') !== null, getComputedStyle(go).opacity]); if (!d.open && ++after > 5) done(seen); else requestAnimationFrame(step); };
      void api.close(); step();
    })`)) as [boolean, boolean, boolean, string][];
    for (const [opened, moving, ghost, opener] of frames)
      expect([moving, ghost, opener]).toEqual(opened ? [true, true, '0'] : [false, false, '1']);
    await page.close();
  });

  test.concurrent('turning back in the middle goes on from the same place', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.evaluate(LOOK);
    const jumps = (await page.evaluate(`(() => {
      const out = []; const turn = (t, run) => { hold(); const a = seek(t); run(); hold(); out.push([a, seek(0)]); };
      api.open(go); turn(120, () => void api.close()); turn(60, () => api.open(go)); turn(90, () => void api.close());
      return out;
    })()`)) as [Look, Look][];
    for (const [a, b] of jumps) {
      expect(apart(a.box, b.box)).toBeLessThan(0.5);
      expect(Math.max(Math.abs(a.see - b.see), Math.abs(a.veil - b.veil), Math.abs(a.skin - b.skin))).toBeLessThan(
        0.02,
      );
    }
    await page.evaluate(`api.open(d.querySelector('button'))`);
    await still(page);
    expect(await page.evaluate(`[d.open, api.isOpen, answers.length]`)).toEqual([true, true, 0]);
    await page.evaluate(`api.close('later')`);
    await page.waitForFunction(`answers.length === 1`);
    expect(await page.evaluate(`[answers[0], document.activeElement.id]`)).toEqual(['later', 'go']);
    await page.close();
  });

  test('the page keeps its place when its scrollbar goes away', async () => {
    const own = await launch(name, { ignoreDefaultArgs: ['--hide-scrollbars'] });
    const page = await open(
      own,
      `${HTML}<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(285px,1fr))">${'<p style="height:700px">Tile</p>'.repeat(6)}</div>`,
    );
    await start(page);
    await page.evaluate(
      `scrollTo(0, 1e6); window.wide = () => [document.getElementById('root').getBoundingClientRect().width, scrollY]`,
    );
    const seen = (await page.evaluate(
      `(() => { const a = wide(); api.open(); const b = wide(); d.close(); const c = wide(); return [a, b, c]; })()`,
    )) as [number, number][];
    expect(seen[0]![1]).toBeGreaterThan(0);
    expect(seen).toEqual([seen[0], seen[0], seen[0]]);
    if (name === 'chromium') expect(seen[0]![0]).toBeLessThan(900);
    await page.waitForFunction(`answers.length === 1 && !document.documentElement.hasAttribute('style')`);
    await own.close();
  });

  test.concurrent('a native close and destroy in the middle leave nothing behind', async () => {
    const page = await open(browser, HTML);
    await start(page);
    await page.evaluate(LOOK);
    const clean = `[d.open, d.hasAttribute('data-moving'), d.hasAttribute('data-closing'), d.querySelector('[data-part="ghost"]') !== null, getComputedStyle(go).opacity, d.getAnimations({ subtree: true }).length]`;
    await page.evaluate(`api.open(go); d.close()`);
    await page.waitForFunction(`answers.length === 1`);
    expect(await page.evaluate(clean)).toEqual([false, false, false, false, '1', 0]);
    expect(await page.evaluate(`(api.open(go), api.destroy(), ${clean})`)).toEqual([
      false,
      false,
      false,
      false,
      '1',
      0,
    ]);
    await page.close();
  });
});
