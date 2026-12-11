import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import type { Browser, Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { baseCss, evalColor, presets, resolveTheme, themeToCss } from '../src/index';
import type { Color, Inputs, Mode, Preset, ResolvedTheme, Tone } from '../src/index';
import { boxes, color, drops, fill, num } from './model-css';

const TONES: Tone[] = ['a', 'b', 'c', 'd'];
const MODES: Mode[] = ['light', 'dark'];
const SIZE = { width: 1330, height: 1500 };
const CHANGED: Record<string, readonly [string, string]> = {
  noon: ['#6A78C4', '#6471B9'],
  keys: ['#D3DFD8', '#DCE7E0'],
};
const ref = (file: string) => {
  const css = readFileSync(new URL(`../../../reference/themes/${file}.css`, import.meta.url), 'utf8').replaceAll(
    '--kl-',
    '--tk-',
  );
  const change = CHANGED[file];
  if (!change) return css;
  if (css.split(change[0]).length !== 2) throw new Error(`${file}: ${change[0]} must appear once in the reference`);
  return css.replace(...change);
};

const REST = { vol: 64, hue: 202.4, mx: 0, my: 0 };
const MOVED = { vol: 40, hue: 116, mx: 0.5, my: -0.3, px: 37, py: 12 };
type Point = typeof REST & { px?: number; py?: number };

const LAYOUT = `
  body{margin:0} .k{min-height:0!important;overflow:visible!important}
  .cell{display:inline-block;vertical-align:top;position:relative;width:300px;height:230px;margin:10px}
  .skip{display:none}
  [data-tile]{position:absolute;left:0;top:0;width:300px;height:230px;transition:none!important}
  .body,.rim,.track,.thumb{position:absolute;display:block}
  .body{left:10px;top:10px;width:150px;height:110px}
  .rim{left:170px;top:10px;width:120px;height:110px}
  .track{left:10px;top:135px;width:120px;height:var(--h0)}
  .thumb{left:150px;top:135px}
  .bars{position:absolute!important;left:215px;top:135px;width:75px;height:60px;padding:0!important;display:block!important}
  .bars i{position:absolute;top:0;height:50px;width:30px}.bars i:last-child{left:40px}
  .bare{position:absolute!important;left:10px;top:200px;width:18px;height:18px;min-height:0!important}.bare+.bare{left:40px}
  .text,.rg,.wv,.th,[data-in]{position:absolute!important;visibility:hidden;left:0;top:0}`;

const REF_USE = `
  [data-tile]{color:var(--ink);filter:var(--shadow,none)}
  .body{background:var(--body)}.rim{background:var(--rim,none)}
  .track{background:var(--track,color-mix(in srgb,currentColor 16%,transparent));border-radius:var(--tr-r,77px);height:var(--tr,52px)!important}
  .thumb{background:var(--tb,var(--onhot));width:var(--tw,6px);height:var(--thh,26px);border-radius:var(--tb-r,3px);box-shadow:var(--tb-s,none);transform:translateX(var(--tx,-12px))}
  .on{color:var(--on,var(--ground))}.hot{color:var(--hot)}.onhot{color:var(--onhot)}.pick{color:var(--pick)}
  .pad{padding:var(--pad)}.scale{line-height:var(--nk,1)}`;

const NEW_USE = `
  .k{box-sizing:border-box;position:relative;background:var(--tk-ground);color:var(--tk-ink0);font-family:var(--tk-font);font-size:var(--tk-font-size);font-weight:var(--tk-font-weight)}
  .k *{box-sizing:border-box}
  .k button{font:inherit;color:inherit;border:0;background:none;padding:0}
  .k [data-wall]{filter:var(--tk-wall-shadow)}
  .k [data-in]{color:inherit;font:inherit}
  [data-tile]{color:var(--tk-ink);filter:var(--tk-shadow,none)}
  [data-tile]:has(button[data-in]:active){translate:0 var(--tk-press-tile);filter:var(--tk-press-shadow,var(--tk-shadow,none))}
  button[data-in]:active{transform:translateY(var(--tk-press-content))}
  .body{background:var(--tk-body)}.alt .body{background:var(--tk-body-alt,var(--tk-body))}.rim{background:var(--tk-rim,none)}
  .track{background:var(--tk-track);border-radius:var(--tk-track-r,77px);height:var(--tk-track-h)!important}
  .thumb{background:var(--tk-thumb,var(--tk-onhot));width:var(--tk-thumb-w);height:var(--tk-thumb-h);border-radius:var(--tk-thumb-r);box-shadow:var(--tk-thumb-shadow);transform:translateX(var(--tk-thumb-x))}
  .bars i{background:var(--tk-bar);border-radius:var(--tk-bar-r);box-shadow:var(--tk-bar-shadow)}.bars i:last-child{background:var(--tk-bar-hot,var(--tk-hot))}
  .bx{display:var(--tk-check-display);width:18px;height:18px;background:var(--tk-check);border:var(--tk-check-line) solid currentColor;border-radius:var(--tk-check-r);box-shadow:var(--tk-check-shadow)}
  [aria-pressed="true"]>.bx{background:var(--tk-check-on)}
  .n{font-family:var(--tk-num);font-weight:var(--tk-num-weight);letter-spacing:var(--tk-num-space);color:var(--tk-num-ink)}
  .mu{color:var(--tk-mu,inherit)}.on{color:var(--tk-on,var(--tk-ground))}.hot{color:var(--tk-hot)}.onhot{color:var(--tk-onhot)}.pick{color:var(--tk-pick)}
  .rg{appearance:none;margin:0;height:var(--tk-range-h,var(--tk-track-h))}.wv i{border-radius:var(--tk-wave-r)}
  .th button{border-radius:var(--tk-button-r,min(22px,var(--tk-r-in)))}
  .pad{padding:var(--tk-pad)}.scale{line-height:var(--tk-num-scale)}`;

const skins = TONES.flatMap((tone) => [false, true].map((guest) => ({ tone, guest, alt: false }))).concat({
  tone: 'c',
  guest: false,
  alt: true,
});

function markup(
  theme: string,
  mode: Mode,
  rootStyle: string,
  style: (part: string, s: (typeof skins)[number]) => string,
): string {
  const cells = skins.map((s) => {
    const css = (part: string) => ` style="${style(part, s).replaceAll('"', "'")}"`;
    return `<div class="cell${s.alt ? ' alt' : ''}">${s.alt ? '' : '<b class="skip"></b>'}<div data-tile data-tone="${s.tone}"${s.guest ? ' data-slot="x"' : ''}${css('tile')}>
      <i class="body"${css('body')}></i><i class="rim"${css('rim')}></i><i class="track"${css('track')}></i><i class="thumb"${css('thumb')}></i>
      <div class="bars"><i${css('bar')}></i><i${css('barHot')}></i></div>
      <button class="bare" aria-pressed="false"><i class="bx"${css('check')}></i></button><button class="bare" aria-pressed="true"><i class="bx"${css('checkOn')}></i></button>
      <button data-in></button><span class="text n"${css('n')}></span><span class="text mu"${css('mu')}></span><span class="text on"${css('on')}></span>
      <span class="text hot"${css('hot')}></span><span class="text onhot"${css('onhot')}></span><span class="text pad"${css('pad')}></span><span class="text scale"${css('scale')}></span>
      <div class="wv"><i${css('wave')}></i></div><input class="rg" type="range"${css('range')}><div class="th"><button${css('button')}></button></div>
    </div></div>`;
  });
  return `<div class="k" data-theme="${theme}" data-mode="${mode}" style="${rootStyle.replaceAll('"', "'")}"><span class="text pick"${` style="${style('pick', skins[0]!)}"`}></span><div data-wall${` style="${style('wall', skins[0]!)}"`}>${cells.join('')}</div></div>`;
}

const inputs = (p: Point): Inputs => ({
  mx: p.mx,
  my: p.my,
  hue: p.hue,
  ...(p.px === undefined ? {} : { px: p.px, py: p.py! }),
});

function modelMarkup(t: ResolvedTheme, p: Point): string {
  const i = inputs(p);
  const fonts = (f: string[]) => f.map((n) => (/ /.test(n) ? `'${n}'` : n)).join(',');
  const root = `background:${color(t.page.ground, i)};color:${color(t.page.ink, i)};font-family:${fonts(t.type.font)};font-size:${t.type.size}px;font-weight:${t.type.weight}`;
  return markup(t.name, t.mode, root, (part, s) => {
    const k = t.tones[s.tone][s.guest ? 'guest' : 'tile'];
    const c = k.controls;
    const check = `display:${c.check.shown ? 'block' : 'none'};width:18px;height:18px;border:${c.check.line}px solid currentColor;border-radius:${num(c.check.r, i)};box-shadow:${boxes(c.check.shadow, i)};background:`;
    const bar = `border-radius:${c.bar.r}px;box-shadow:${boxes(c.bar.shadow, i)};background:`;
    const table: Record<string, string> = {
      pick: `color:${color(t.page.pick, i)}`,
      wall: `filter:${drops(t.page.shadow, i)}`,
      tile: `color:${color(k.ink, i)};filter:${drops(k.shadow, i)}`,
      body: `background:${fill(s.alt ? (k.bodyAlt ?? k.body) : k.body, i)}`,
      rim: `background:${fill(k.rim, i)}`,
      track: `background:${fill(c.track.fill, i)};border-radius:${c.track.r ?? 77}px;height:${c.track.height}px`,
      thumb: `background:${fill(c.thumb.fill, i)};width:${c.thumb.w}px;height:${c.thumb.h}px;border-radius:${c.thumb.r}px;box-shadow:${boxes(c.thumb.shadow, i)};transform:translateX(${c.thumb.x}px)`,
      bar: bar + fill(c.bar.fill, i),
      barHot: bar + fill(c.bar.hot, i),
      check: check + fill(c.check.fill, i),
      checkOn: check + fill(c.check.on, i),
      n: `font-family:${fonts(t.type.num.font)};font-weight:${t.type.num.weight};letter-spacing:${t.type.num.space}em;color:${color(k.numInk, i)}`,
      mu: `color:${color(k.mu, i)}`,
      on: `color:${color(k.on, i)}`,
      hot: `color:${color(k.hot, i)}`,
      onhot: `color:${color(k.onhot, i)}`,
      pad: `padding:${k.pad}px`,
      scale: `line-height:${t.type.num.scale}`,
      wave: `border-radius:${c.waveR}px`,
      range: `appearance:none;margin:0;height:${c.track.rangeHeight}px`,
      button: `border-radius:${c.buttonR ?? 'min(22px,var(--tk-r-in))'}${c.buttonR === null ? '' : 'px'}`,
    };
    return table[part]!;
  });
}

const read = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const out: string[] = [];
    const add = (el: Element, name: string, props: string[]) => {
      const s = getComputedStyle(el) as unknown as Record<string, string>;
      for (const p of props) out.push(`${name} ${p}: ${s[p]}`);
    };
    const paint = ['backgroundImage', 'backgroundColor', 'backgroundPosition', 'backgroundSize', 'backgroundRepeat'];
    add(document.querySelector('.k')!, 'root', ['backgroundColor', 'color', 'fontFamily', 'fontSize', 'fontWeight']);
    add(document.querySelector('.pick')!, 'pick', ['color']);
    add(document.querySelector('[data-wall]')!, 'wall', ['filter']);
    document.querySelectorAll('.cell').forEach((cell, n) => {
      const tile = cell.querySelector('[data-tile]') as HTMLElement;
      const id = `${n}:${tile.dataset['tone']}${tile.dataset['slot'] ? ' guest' : ''}${cell.classList.contains('alt') ? ' alt' : ''}`;
      const at = (q: string, props: string[]) =>
        cell.querySelectorAll(q).forEach((el, k) => add(el, `${id} ${q}${k}`, props));
      add(tile, id, ['color', 'filter']);
      at('.body,.rim', paint);
      at('.track', [...paint, 'height', 'borderRadius']);
      at('.thumb', [...paint, 'width', 'height', 'borderRadius', 'boxShadow', 'transform']);
      at('.bars i', [...paint, 'borderRadius', 'boxShadow']);
      at('.bx', ['display']);
      if (getComputedStyle(cell.querySelector('.bx')!).display !== 'none')
        at('.bx', [...paint, 'borderRadius', 'boxShadow', 'borderTopWidth', 'borderTopColor']);
      at('.n', ['fontFamily', 'fontWeight', 'letterSpacing', 'color']);
      at('.mu,.on,.hot,.onhot', ['color']);
      at('.pad', ['paddingTop']);
      at('.scale', ['lineHeight']);
      at('.wv i,.th button', ['borderRadius']);
      at('.rg', ['height']);
    });
    return out;
  });

const tidy = (line: string) =>
  line
    .replaceAll('"', '')
    .replace(/rgba?\(([^)]+)\)/g, (_, v: string) => {
      const [r, g, b, a = '1'] = v.split(/[,/ ]+/).filter(Boolean);
      return `rgb(${r} ${g} ${b} ${Math.round(Number(a) * 255)})`;
    })
    .replace(/letterSpacing: 0px/, 'letterSpacing: normal')
    .replace(/-?\d+\.\d+/g, (n) => String(Number(Number(n).toFixed(3))));

const isPaint = (line: string) => / background\w+: /.test(line) && !line.startsWith('root');

let browser: Browser;
let refPage: Page;
let newPage: Page;
let modelPage: Page;
let judge: Page;

beforeAll(async () => {
  browser = await chromium.launch({ executablePath: process.env['CHROMIUM'] ?? '/usr/bin/chromium' });
  [refPage, newPage, modelPage, judge] = (await Promise.all(
    [1, 2, 3, 4].map(() => browser.newPage({ viewport: SIZE })),
  )) as [Page, Page, Page, Page];
});
afterAll(async () => {
  await browser.close();
  process.stdout.write(`largest channel difference, model against reference: ${JSON.stringify(worst)}\n`);
});

async function show(page: Page, css: string, body: string) {
  await page.setContent(`<!doctype html><style>${css}${LAYOUT}</style>${body}`);
}

const liveVars = (p: Point, hue: string) =>
  `--tk-mx:${p.mx};--tk-my:${p.my};${hue}${p.px === undefined ? '' : `;--tk-px:${p.px}px;--tk-py:${p.py}px`}`;

async function pixels(a: Buffer, b: Buffer): Promise<{ max: number; over: number }> {
  return judge.evaluate(
    async ([x, y]) => {
      const load = async (s: string) => {
        const img = new Image();
        img.src = `data:image/png;base64,${s}`;
        await img.decode();
        const c = new OffscreenCanvas(img.width, img.height).getContext('2d')!;
        c.drawImage(img, 0, 0);
        return c.getImageData(0, 0, img.width, img.height).data;
      };
      const [p, q] = [await load(x!), await load(y!)];
      let max = 0;
      let over = 0;
      for (let i = 0; i < p.length; i++) {
        const d = Math.abs(p[i]! - q[i]!);
        if (d > max) max = d;
        if (d > 2) over++;
      }
      return { max, over };
    },
    [a.toString('base64'), b.toString('base64')],
  );
}

const worst: Record<string, number> = {};
const hueOf = (preset: Preset, p: Point) => (preset.name === 'tone' ? p.hue : 0);

describe.each(Object.keys(presets))('%s', (name) => {
  const preset = presets[name]!;
  for (const mode of MODES) {
    for (const [label, point] of [
      ['at rest', REST],
      ['with live inputs', MOVED],
    ] as [string, Point][]) {
      test(`${mode} ${label}: CSS and model equal the reference`, async () => {
        const none = () => '';
        await show(
          refPage,
          ref('content') + ref(name) + REF_USE,
          markup(name, mode, liveVars(point, `--vol:${point.vol}`), none),
        );
        await show(
          newPage,
          baseCss() + themeToCss(preset) + NEW_USE,
          markup(name, mode, liveVars(point, `--tk-hue:${point.hue}`), none),
        );
        await show(
          modelPage,
          '.k *{box-sizing:border-box}.k button{font:inherit;color:inherit;border:0;background:none;padding:0}',
          modelMarkup(resolveTheme(preset, mode), { ...point, hue: hueOf(preset, point) }),
        );
        const [a, b, c] = await Promise.all([refPage, newPage, modelPage].map(async (p) => (await read(p)).map(tidy)));
        expect(a!.length).toBeGreaterThan(300);
        expect(b).toEqual(a);
        expect(c!.filter((l) => !isPaint(l))).toEqual(a!.filter((l) => !isPaint(l)));
        const [x, y] = await Promise.all([refPage, modelPage].map((p) => p.screenshot()));
        const diff = await pixels(x!, y!);
        worst[name] = Math.max(worst[name] ?? 0, diff.max);
        expect(diff.over, `max ${diff.max}`).toBe(0);
      });
    }
  }
});

test('pressed state equals the reference', async () => {
  const state = (page: Page) =>
    page.evaluate(() =>
      [...document.querySelectorAll('[data-tile]')].map((t) => {
        const s = getComputedStyle(t);
        return `${s.translate} ${s.filter} ${getComputedStyle(t.querySelector('button[data-in]')!).transform}`;
      }),
    );
  const place =
    '.cell{width:60px!important;height:60px!important}[data-in]{visibility:visible!important;width:40px;height:40px;z-index:9}.k button[data-in]{padding:0}';
  for (const name of ['keys', 'remote', 'device', 'masonry']) {
    for (const mode of MODES) {
      await show(
        refPage,
        ref('content') + ref(name) + REF_USE + place,
        markup(name, mode, '', () => ''),
      );
      await show(
        newPage,
        baseCss() + themeToCss(presets[name]!) + NEW_USE + place,
        markup(name, mode, '', () => ''),
      );
      const idle = await state(refPage);
      for (let n = 0; n < 8; n++) {
        const [a, b] = await Promise.all(
          [refPage, newPage].map(async (page) => {
            const box = (await page.locator('button[data-in]').nth(n).boundingBox())!;
            await page.mouse.move(box.x + 20, box.y + 20);
            await page.mouse.down();
            const s = (await state(page))[n]!;
            await page.mouse.up();
            return tidy(s)
              .replace(/^none /, '0px ')
              .replace(/ matrix\(1, 0, 0, 1, 0, 0\)$/, ' none');
          }),
        );
        expect(b, `${name} ${mode} ${n}`).toBe(a);
        if (name !== 'masonry') expect(a).not.toBe(tidy(idle[n]!).replace(/^none /, '0px '));
      }
    }
  }
});

test('thumb offsets equal the reference margins', () => {
  for (const [name, preset] of Object.entries(presets)) {
    const margin = /slider-thumb\{margin-top:(-?\d+)px\}/.exec(ref(name));
    const { thumb, track } = resolveTheme(preset).tones.a.tile.controls;
    if (margin) expect((track.height - thumb.h) / 2 + thumb.y, name).toBe(Number(margin[1]));
    else expect(thumb.y, name).toBe(0);
  }
});

test('oklch converts to the same sRGB bytes Chromium paints', async () => {
  const list: { c: Color; i: Inputs }[] = [];
  const walk = (v: unknown, i: Inputs) => {
    if (!v || typeof v !== 'object') return;
    if ('oklch' in v) list.push({ c: v as Color, i });
    else Object.values(v).forEach((x) => walk(x, i));
  };
  for (const mode of MODES)
    for (let hue = 0; hue < 360; hue += 45) walk(resolveTheme(presets['tone']!, mode), { mx: 0.4, my: 0, hue });
  const painted = await judge.evaluate(
    (css) => {
      const c = new OffscreenCanvas(1, 1).getContext('2d')!;
      return css.map((s) => {
        c.fillStyle = s;
        c.fillRect(0, 0, 1, 1);
        return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)];
      });
    },
    list.map(({ c, i }) => color(c, i)),
  );
  let worst = 0;
  list.forEach(({ c, i }, n) =>
    evalColor(c, i)
      .slice(0, 3)
      .forEach((v, k) => (worst = Math.max(worst, Math.abs(v * 255 - painted[n]![k]!)))),
  );
  expect(list.length).toBeGreaterThan(500);
  expect(worst).toBeLessThan(1.01);
});
