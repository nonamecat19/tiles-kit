import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright-core';
import type { Browser, LaunchOptions, Page } from 'playwright-core';
import { build } from 'vite';
import { baseCss, presets, themeToCss } from '@tiles-kit/themes';

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export const BROWSERS = (process.env['TILES_KIT_BROWSERS'] ?? 'chromium,firefox').split(',') as (
  'chromium' | 'firefox' | 'webkit'
)[];
export const launch = async (name: (typeof BROWSERS)[number], options: LaunchOptions = {}): Promise<Browser> => {
  await library();
  return { chromium, firefox, webkit }[name].launch(options);
};

let bundle: Promise<string> | undefined;
const library = () =>
  (bundle ??= build({
    configFile: false,
    logLevel: 'silent',
    resolve: { alias: [{ find: '@tiles-kit/core/engine', replacement: path('../../core/src/engine.ts') }] },
    build: {
      write: false,
      target: 'es2022',
      lib: { entry: path('../src/index.ts'), name: 'UI', formats: ['iife'], fileName: () => 'ui.js' },
    },
  }).then((out) => ((Array.isArray(out) ? out[0] : out) as { output: { code: string }[] }).output[0]!.code));

export const styles = () =>
  readFileSync(path('../../core/css/core.css'), 'utf8') +
  baseCss() +
  Object.values(presets).map(themeToCss).join('') +
  readFileSync(path('../css/components.css'), 'utf8').replace(/@import '\.\/(.+?)';\n?/g, (_, name: string) =>
    readFileSync(path(`../css/${name}`), 'utf8'),
  );

export async function open(
  browser: Browser,
  html: string,
  options: { theme?: string; mode?: string; width?: number; reducedMotion?: 'reduce' | 'no-preference' } = {},
): Promise<Page> {
  const { theme = 'masonry', mode = 'light', width = 900, reducedMotion = 'no-preference' } = options;
  const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion });
  await page.setContent(`<!doctype html><html lang="en"><title>t</title><style>${styles()}
    body{margin:0}#root{min-height:800px;padding:20px;background:var(--tk-ground);color:var(--tk-ink0);font:var(--tk-font-weight) var(--tk-font-size)/1.3 var(--tk-font)}
    </style><div id="root" data-theme="${theme}" data-mode="${mode}">${html}</div></html>`);
  await page.addScriptTag({ content: await library() });
  return page;
}

export const quiet = (page: Page) =>
  page.evaluate(`(async () => {
    const places = () => [...document.querySelectorAll('[data-tk],[data-part],option')].map((e) => Object.values(e.getBoundingClientRect().toJSON())).join();
    const fades = () => document.getAnimations().some((a) => a.playState === 'running' && a.timeline === document.timeline && a.effect.getComputedTiming().endTime !== Infinity);
    for (let still = 0, last = ''; still < 5; ) {
      await new Promise((done) => requestAnimationFrame(done));
      const now = places();
      still = now === last && !fades() ? still + 1 : 0;
      last = now;
    }
  })()`);

export async function stopClock(page: Page): Promise<(ms: number) => Promise<void>> {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  return (ms) => page.clock.runFor(ms);
}

export const PRESETS = Object.keys(presets).flatMap((theme) => ['light', 'dark'].map((mode) => [theme, mode] as const));

export async function lowContrast(
  browser: Browser,
  html: string,
  theme: string,
  mode: string,
  least = 4.5,
): Promise<[string, number][]> {
  const page = await open(browser, html, { theme, mode });
  const spots = (await page.evaluate(
    `[...document.querySelectorAll('[data-text]')].map((e) => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.fillStyle = getComputedStyle(e).color; c.fillRect(0, 0, 1, 1); const b = e.getBoundingClientRect(); return { name: e.dataset.text, ink: [...c.getImageData(0, 0, 1, 1).data], box: [b.left, b.top + scrollY, b.width, b.height] }; })`,
  )) as { name: string; ink: number[]; box: number[] }[];
  await page.addStyleTag({ content: '[data-text]{color:transparent!important}' });
  const shot = (await page.screenshot({ fullPage: true })).toString('base64');
  const low = (await page.evaluate(`(async () => {
    const spots = ${JSON.stringify(spots)};
    const image = new Image(); image.src = 'data:image/png;base64,${shot}'; await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const c = canvas.getContext('2d', { willReadFrequently: true }); c.drawImage(image, 0, 0);
    const lum = (p) => [0, 1, 2].map((i) => p[i] / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
    return spots.map(({ name, ink, box }) => {
      const d = c.getImageData(...box.map(Math.round)).data; let worst = 21;
      for (let i = 0; i < d.length; i += 4) { const a = ink[3] / 255, back = [d[i], d[i + 1], d[i + 2]], text = back.map((v, n) => v * (1 - a) + ink[n] * a), x = lum(text), y = lum(back); worst = Math.min(worst, (Math.max(x, y) + .05) / (Math.min(x, y) + .05)); }
      return [name, +worst.toFixed(2)];
    }).filter(([, v]) => v < ${least});
  })()`)) as [string, number][];
  await page.close();
  return low;
}
