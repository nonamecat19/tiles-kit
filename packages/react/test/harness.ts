import { fileURLToPath } from 'node:url';
import type { ReactNode } from 'react';
import type { Browser, Page } from 'playwright-core';
import { renderToString } from 'react-dom/server';
import { build } from 'vite';
import { styles } from '../../components/test/browser.helpers';

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export interface Markup {
  head: string;
  body: string;
}

export function render(node: ReactNode): Markup {
  const html = renderToString(node);
  const head = /^(<style[^>]*>[^<]*<\/style>)*/.exec(html)![0];
  return { head, body: html.slice(head.length) };
}

export async function bundle(entry: string): Promise<string> {
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    mode: 'development',
    define: { 'process.env.NODE_ENV': '"development"' },
    resolve: {
      alias: [
        { find: /^@tile-kit\/core$/, replacement: path('../../core/src/index.ts') },
        { find: /^@tile-kit\/core\/engine$/, replacement: path('../../core/src/engine.ts') },
        { find: /^@tile-kit\/components$/, replacement: path('../../components/src/index.ts') },
        { find: /^@tile-kit\/themes$/, replacement: path('../../themes/src/index.ts') },
      ],
    },
    build: {
      write: false,
      minify: false,
      target: 'es2022',
      lib: { entry: path(entry), name: 'Client', formats: ['iife'], fileName: () => 'client.js' },
    },
  });
  return ((Array.isArray(out) ? out[0] : out) as { output: { code: string }[] }).output[0]!.code;
}

export interface Opened {
  page: Page;
  problems: string[];
  log: () => Promise<string[]>;
}

export async function load(
  browser: Browser,
  script: string,
  { head, body }: Markup,
  { motion = false, data = {} }: { motion?: boolean; data?: Record<string, string> } = {},
): Promise<Opened> {
  const page = await browser.newPage({
    viewport: { width: 900, height: 900 },
    reducedMotion: motion ? 'no-preference' : 'reduce',
  });
  const problems: string[] = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(String(e)));
  await page.setContent(
    `<!doctype html><html lang="en"><head><title>t</title>${head}<style>${styles()}</style></head><body><div id="app">${body}</div></body></html>`,
  );
  await page.evaluate(`Object.assign(document.body.dataset, ${JSON.stringify(data)})`);
  await page.addScriptTag({ content: script });
  return { page, problems, log: () => page.evaluate('window.log ?? []') };
}

export const press = (page: Page, text: string) => page.getByRole('button', { name: text, exact: true }).click();
