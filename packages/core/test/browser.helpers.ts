import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright-core';
import type { Browser, Page } from 'playwright-core';
import { build } from 'vite';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

export const BROWSERS = (process.env['TILES_KIT_BROWSERS'] ?? 'chromium,firefox').split(',') as (
  'chromium' | 'firefox' | 'webkit'
)[];

export const launch = (name: (typeof BROWSERS)[number]): Promise<Browser> =>
  ({ chromium, firefox, webkit })[name].launch();

let bundle: Promise<string> | undefined;
export const library = () =>
  (bundle ??= build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      target: 'es2022',
      lib: {
        entry: fileURLToPath(new URL('../src/index.ts', import.meta.url)),
        name: 'TilesKit',
        formats: ['iife'],
        fileName: () => 'k.js',
      },
    },
  }).then((out) => ((Array.isArray(out) ? out[0] : out) as { output: { code: string }[] }).output[0]!.code));

const renamed = (path: string) =>
  read(path)
    .replaceAll('Kladka', 'TilesKit')
    .replace(/\bkl(?=-)/g, 'tk');
export const demo = () => /<main[\s\S]*<\/main>/.exec(renamed('../../../reference/demo.html'))![0];
export const coreCss = () => read('../css/core.css');
export const prototype = () => ({
  css: renamed('../../../reference/core/core.css'),
  js: ['layout', 'shape', 'motion', 'scene', 'wall'].map((f) => renamed(`../../../reference/core/${f}.js`)).join('\n'),
});

export async function open(
  browser: Browser,
  options: {
    html?: string;
    css?: string;
    width?: number;
    dir?: 'ltr' | 'rtl';
    reducedMotion?: 'reduce' | 'no-preference';
    old?: boolean;
    start?: string;
  } = {},
): Promise<Page> {
  const { html = demo(), css = '', width = 1000, reducedMotion = 'no-preference', old = false } = options;
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion });
  const core = old ? prototype() : { css: coreCss(), js: await library() };
  await page.setContent(
    `<!doctype html><style>body{margin:0}button{font:inherit}${core.css}${css}</style><div id="root" data-theme="t">${html}</div>`,
  );
  await page.addScriptTag({ content: core.js });
  await page.evaluate(
    options.start ?? `window.el = document.querySelector('[data-wall]'); window.wall = TilesKit.wall(el)`,
  );
  return page;
}

export const rest = (page: Page) =>
  page.evaluate(`new Promise((done) => {
    let last = '', same = 0;
    const look = () => {
      const now = [...document.querySelectorAll('[data-tile]')].map((t) => t.style.cssText).join();
      same = now === last ? same + 1 : 0;
      last = now;
      same > 4 ? done() : requestAnimationFrame(look);
    };
    look();
  })`);

export const geometry = (page: Page) =>
  page.evaluate(`Object.fromEntries([...document.querySelectorAll('[data-tile]')].map((t) => {
    const m = new DOMMatrix(getComputedStyle(t).transform);
    return [t.dataset.tile, [m.e, m.f, parseFloat(t.style.width), parseFloat(t.style.height), t.style.getPropertyValue('--tk-path')]];
  }))`) as Promise<Record<string, [number, number, number, number, string]>>;
