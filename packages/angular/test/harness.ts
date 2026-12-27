import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Browser, Page } from 'playwright-core';
import { build } from 'vite';
import type { Plugin } from 'vite';
import { expect } from 'vitest';
import { styles } from '../../components/test/browser.helpers';
import { angular } from '../compile';
import { alias } from '../vite.config';
import { bundle as bundleWith, load as loadWith } from '../../binding/test/harness';
import type { Opened } from '../../binding/test/harness';

export { press } from '../../binding/test/harness';
export type { Opened } from '../../binding/test/harness';

const pathOf = (entry: string) => fileURLToPath(new URL(entry, import.meta.url));

export const compiled = (...entries: string[]): Plugin => angular(entries.map(pathOf), 'tsconfig.json');

export const bundle = (entry: string, plugin = compiled(entry)): Promise<string> =>
  bundleWith(new URL(entry, import.meta.url), { plugins: [plugin] });

export const frames = (page: Page, count = 6): Promise<void> =>
  page.evaluate(async (left) => {
    while (left--) await new Promise(requestAnimationFrame);
  }, count);

export async function load(
  browser: Browser,
  script: string,
  { story = '', motion = false, isBroken = false }: { story?: string; motion?: boolean; isBroken?: boolean } = {},
): Promise<Opened> {
  const markup = { head: '', body: '<test-app></test-app>' };
  const opened = await loadWith(browser, script, markup, { motion, data: { story } });
  const state = async () => [await opened.page.evaluate('typeof window.unmount'), ...(isBroken ? [] : opened.problems)];
  await expect.poll(state).toEqual(['function']);
  return opened;
}

export const SERVER = './server.entry.ts';
type Server = typeof import('./server.entry');

export async function serve(plugin = compiled(SERVER)): Promise<Server> {
  const entry = pathOf(SERVER);
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    mode: 'development',
    plugins: [plugin],
    resolve: { alias },
    ssr: { noExternal: true },
    build: {
      write: false,
      minify: false,
      target: 'es2022',
      ssr: entry,
      rolldownOptions: { output: { codeSplitting: false } },
    },
  });
  const { code } = (out as unknown as { output: { code: string }[] }).output[0]!;
  const folder = await mkdtemp(join(tmpdir(), 'tiles-kit-angular-'));
  const file = join(folder, 'server.mjs');
  await writeFile(file, code);
  try {
    return (await import(pathToFileURL(file).href)) as Server;
  } finally {
    await rm(folder, { recursive: true });
  }
}

export interface Hydrated extends Opened {
  kept: { lost: string[]; skipped: number; isHydrated: boolean };
}

export async function hydrate(browser: Browser, script: string, html: string): Promise<Hydrated> {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 }, reducedMotion: 'reduce' });
  const problems: string[] = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(String(e)));
  await page.setContent(html.replace('</head>', `<style>${styles()}</style></head>`));
  await page.evaluate(`window.served = [...document.querySelectorAll("test-app, test-app *")]`);
  await page.addScriptTag({ content: script });
  const state = async () => [await page.evaluate('typeof window.unmount'), ...problems];
  await expect.poll(state).toEqual(['function']);
  const kept = (await page.evaluate(`({
    lost: served.filter((one) => !one.isConnected && !one.matches('[data-part="plot"], [data-part="plot"] *')).map((one) => one.outerHTML.slice(0, 200)),
    skipped: ngDevMode.componentsSkippedHydration,
    isHydrated: ngDevMode.hydratedNodes > 0,
  })`)) as Hydrated['kept'];
  return { page, problems, kept, log: () => page.evaluate('window.log ?? []') };
}
