import { fileURLToPath } from 'node:url';
import type { Browser, Page } from 'playwright-core';
import { build } from 'vite';
import type { InlineConfig, Plugin } from 'vite';
import { styles } from '../../components/test/browser.helpers';

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export interface Markup {
  head: string;
  body: string;
}

export async function bundle(entry: URL, extra: InlineConfig = {}, name = 'Client'): Promise<string> {
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    mode: 'development',
    ...extra,
    define: { 'process.env.NODE_ENV': '"development"', ...extra.define },
    resolve: {
      alias: [
        { find: /^@tiles-kit\/binding$/, replacement: path('../src/index.ts') },
        { find: /^@tiles-kit\/core$/, replacement: path('../../core/src/index.ts') },
        { find: /^@tiles-kit\/core\/engine$/, replacement: path('../../core/src/engine.ts') },
        { find: /^@tiles-kit\/components$/, replacement: path('../../components/src/index.ts') },
        { find: /^@tiles-kit\/themes$/, replacement: path('../../themes/src/index.ts') },
        { find: /^@tiles-kit\/themes\/dom$/, replacement: path('../../themes/src/dom.ts') },
      ],
    },
    build: {
      write: false,
      minify: false,
      target: 'es2022',
      lib: { entry: fileURLToPath(entry), name, formats: ['iife'], fileName: () => 'client.js' },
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

export function samples(name: 'vue' | 'svelte' | 'angular'): Plugin {
  const home = path(`../../${name}/package.json`);
  const kit = path(`../../${name}/src/index.ts`);
  const outside = path('../../../apps/docs/stories/guides/samples/');
  return {
    name: 'tiles-kit-samples',
    enforce: 'pre',
    resolveId(id, importer) {
      if (id === `@tiles-kit/${name}`) return kit;
      if (id === `@tiles-kit/${name}/css`) return '\0css';
      return importer?.startsWith(outside) && !/^[./\0]|^@tiles-kit\//.test(id)
        ? this.resolve(id, home, { skipSelf: true })
        : null;
    },
    load: (id) => (id === '\0css' ? '' : null),
  };
}
