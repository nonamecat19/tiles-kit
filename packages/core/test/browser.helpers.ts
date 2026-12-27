import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright-core';
import type { Browser, Page } from 'playwright-core';
import { build } from 'vite';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

export const BROWSERS = (process.env['TILES_KIT_BROWSERS'] ?? 'chromium,firefox').split(',') as (
  'chromium' | 'firefox' | 'webkit'
)[];

export const launch = async (name: (typeof BROWSERS)[number]): Promise<Browser> => {
  await library();
  return { chromium, firefox, webkit }[name].launch();
};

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

export const demoTiles = () => read('./saved/demo-tiles.json').trim();
export const demo = () => read('./saved/demo.html').trim();
export const coreCss = () => read('../css/core.css');

const WAITS = `
  window.measured = () => new Promise((done) => {
    const sizes = new ResizeObserver(() => { sizes.disconnect(); done(); });
    sizes.observe(document.documentElement);
  });
  window.moving = () => new Promise((done) => {
    const marks = new MutationObserver(() => { if (el.hasAttribute('data-moving')) { marks.disconnect(); done(); } });
    marks.observe(el, { attributes: true, attributeFilter: ['data-moving'] });
  });`;

export async function open(
  browser: Browser,
  options: {
    html?: string;
    css?: string;
    width?: number;
    dir?: 'ltr' | 'rtl';
    reducedMotion?: 'reduce' | 'no-preference';
    options?: object;
    start?: string;
  } = {},
): Promise<Page> {
  const { html = demo(), css = '', width = 1000, reducedMotion = 'no-preference' } = options;
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion });
  await page.setContent(
    `<!doctype html><style>body{margin:0}button{font:inherit}${coreCss()}${css}</style><div id="root" data-theme="t">${html}</div>`,
  );
  await page.addScriptTag({ content: await library() });
  await page.evaluate(`window.demoTiles = ${demoTiles()};${WAITS}`);
  await page.evaluate(
    options.start ??
      `window.el = document.querySelector('[data-wall]'); window.wall = TilesKit.wall(el, ${options.html ? JSON.stringify(options.options ?? {}) : '{ tiles: demoTiles }'})`,
  );
  return page;
}

export const measured = (page: Page) => page.evaluate('measured()');
export const rest = (page: Page) => page.evaluate('wall.settled()');

export const geometry = (page: Page) =>
  page.evaluate(`Object.fromEntries([...document.querySelectorAll('[data-tile]')].map((t) => {
    const m = new DOMMatrix(getComputedStyle(t).transform);
    return [t.dataset.tile, [m.e, m.f, parseFloat(t.style.width), parseFloat(t.style.height), t.style.getPropertyValue('--tk-path')]];
  }))`) as Promise<Record<string, [number, number, number, number, string]>>;
