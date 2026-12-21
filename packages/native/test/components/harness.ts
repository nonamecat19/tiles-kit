import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright-core';
import type { Browser, BrowserContextOptions, Page } from 'playwright-core';
import { build } from 'vite';
import { afterAll, beforeAll, expect } from 'vitest';
import { presets } from '@tile-kit/themes';

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export const BROWSERS = (process.env['TILE_KIT_BROWSERS'] ?? 'chromium,firefox').split(',') as (
  'chromium' | 'firefox' | 'webkit'
)[];
export const PRESETS = Object.keys(presets).flatMap((theme) =>
  (['light', 'dark'] as const).map((mode) => [theme, mode] as const),
);

export interface SceneOptions {
  theme?: string;
  mode?: 'light' | 'dark' | 'system';
  bare?: boolean;
}
export interface OpenOptions extends SceneOptions {
  width?: number;
  height?: number;
  dir?: 'ltr' | 'rtl';
  fontScale?: number;
  context?: BrowserContextOptions;
}
export type Device = 'ios' | 'android';
export interface Opened {
  page: Page;
  problems: string[];
  log: () => Promise<string[]>;
}

const DEFINE = { 'process.env.NODE_ENV': '"development"', __DEV__: 'true', global: 'globalThis' };

const STANDINS: Record<string, string> = {
  'react-native': `export * from 'react-native-web';
export const TurboModuleRegistry = { get: () => null, getEnforcing: () => ({}) };`,
  '@react-native/assets-registry/registry': 'export const getAssetByID = () => undefined;',
};

const device = (os: string) => `${STANDINS['react-native']}
import { createElement } from 'react';
import * as Web from 'react-native-web';
export const Platform = { OS: '${os}', select: (all) => all.${os} ?? all.native ?? all.default };
export const useWindowDimensions = () => ({ ...Web.useWindowDimensions(), fontScale: globalThis.fontScale ?? 1 });
export const View = (props) =>
  createElement(Web.View, { ...props, dataSet: { spoken: props.accessibilityRole ?? props.role } });`;

const reactNativeWeb = (os?: Device) => ({
  name: 'react-native-web',
  enforce: 'pre' as const,
  resolveId: (id: string) => (id in STANDINS ? `\0${id}` : null),
  load: (id: string) => (os && id === '\0react-native' ? device(os) : (STANDINS[id.slice(1)] ?? null)),
});

export async function bundle(scene: string, os?: Device): Promise<string> {
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    mode: 'development',
    define: DEFINE,
    root: path('../..'),
    plugins: [reactNativeWeb(os)],
    resolve: {
      extensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js', '.mjs', '.json'],
      alias: [
        { find: /^@tile-kit\/themes$/, replacement: path('../../../themes/src/index.ts') },
        { find: /^@tile-kit\/native\/components$/, replacement: path('../../src/components/index.ts') },
      ],
    },
    build: {
      write: false,
      minify: false,
      target: 'es2022',
      lib: { entry: path(scene), name: 'Scenes', formats: ['iife'], fileName: () => 'scenes.js' },
    },
  });
  return ((Array.isArray(out) ? out[0] : out) as { output: { code: string }[] }).output[0]!.code;
}

export async function open(
  browser: Browser,
  script: string,
  scene: string,
  { width = 420, height = 800, dir = 'ltr', fontScale = 1, context = {}, ...options }: OpenOptions = {},
): Promise<Opened> {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', ...context });
  const problems: string[] = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(String(e)));
  await page.setContent(
    `<!doctype html><html lang="en" dir="${dir}"><head><title>t</title><style>html,body,#app{height:100%;margin:0}#app{display:flex;flex-direction:column}</style></head><body><div id="app"></div></body></html>`,
  );
  await page.evaluate(`globalThis.fontScale = ${fontScale}`);
  await page.addScriptTag({ content: script });
  await page.evaluate(`show(${JSON.stringify(scene)}, ${JSON.stringify(options)})`);
  await settle(page);
  return { page, problems, log: () => page.evaluate('window.log ?? []') };
}

export const settle = (page: Page) =>
  page.evaluate(
    'new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 60))))',
  );

export function useStage(name: (typeof BROWSERS)[number], scene: string, os?: Device) {
  let browser: Browser;
  let script: string;
  beforeAll(async () => {
    [browser, script] = await Promise.all([{ chromium, firefox, webkit }[name].launch(), bundle(scene, os)]);
  }, 60000);
  afterAll(() => browser?.close());
  return {
    async open(what: string, options?: OpenOptions): Promise<Opened> {
      const opened = await open(browser, script, what, options);
      expect(opened.problems).toEqual([]);
      return opened;
    },
  };
}

export async function lowContrast(page: Page, least = 4.5): Promise<[string, number][]> {
  const found = (await page.evaluate(`[...document.querySelectorAll('#app *')]
    .filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[aria-disabled="true"],[aria-busy="true"]'))
    .map((e) => {
      const range = document.createRange(); range.selectNodeContents(e);
      const b = range.getBoundingClientRect();
      const ink = getComputedStyle(e).color.match(/[\\d.]+/g).map(Number);
      return { name: e.textContent, ink: [ink[0], ink[1], ink[2], ink[3] ?? 1], box: [b.left, b.top + scrollY, b.width, b.height] };
    })`)) as { name: string; ink: number[]; box: number[] }[];
  const spots = found.filter(({ box }) => box[2]! >= 1 && box[3]! >= 1);
  if (!spots.length) throw new Error('no text to measure');
  await page.addStyleTag({ content: '#app *{color:transparent!important}' });
  const shot = (await page.screenshot({ fullPage: true })).toString('base64');
  return page.evaluate(`(async () => {
    const image = new Image(); image.src = 'data:image/png;base64,${shot}'; await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
    const c = canvas.getContext('2d', { willReadFrequently: true }); c.drawImage(image, 0, 0);
    const lum = (p) => p.map((v) => v / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
    return ${JSON.stringify(spots)}.map(({ name, ink, box }) => {
      const d = c.getImageData(...box.map(Math.round)).data; let worst = 21;
      for (let i = 0; i < d.length; i += 4) {
        const back = [d[i], d[i + 1], d[i + 2]], text = back.map((v, n) => v * (1 - ink[3]) + ink[n] * ink[3]);
        const x = lum(text), y = lum(back);
        worst = Math.min(worst, (Math.max(x, y) + .05) / (Math.min(x, y) + .05));
      }
      return [name, +worst.toFixed(2)];
    }).filter(([, v]) => v < ${least});
  })()`) as Promise<[string, number][]>;
}
