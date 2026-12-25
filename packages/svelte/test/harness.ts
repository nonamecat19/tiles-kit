import { svelte } from '@sveltejs/vite-plugin-svelte';
import type { Browser, Page } from 'playwright-core';
import type { Component } from 'svelte';
import { render as renderToString } from 'svelte/server';
import { bundle as bundleWith, load } from '../../binding/test/harness';
import type { Markup, Opened } from '../../binding/test/harness';
import { SCENES } from './scenes/index';

export { load, press } from '../../binding/test/harness';
export type { Markup, Opened } from '../../binding/test/harness';

export const bundle = (entry: string): Promise<string> =>
  bundleWith(new URL(entry, import.meta.url), {
    plugins: [svelte({ configFile: false, compilerOptions: { dev: true } })],
  });

export function render<P extends Record<string, any>>(app: Component<P>, props?: P): Markup {
  const { head, body } = renderToString(app as Component<any>, { props: props ?? {} });
  return { head, body };
}

export const scenes = (): Promise<string> => bundle('./scenes.client.ts');

export const renderScene = (story: string): Markup => render(...SCENES[story]!);

export const plain = ({ body }: Markup): string => body.replace(/<!--[^]*?-->/g, '');

export const openScene = (
  browser: Browser,
  script: string,
  story: string,
  { motion = false, fresh = false } = {},
): Promise<Opened> =>
  load(browser, script, fresh ? { head: '', body: '' } : renderScene(story), { motion, data: { story } });

export const frames = (page: Page, count = 3): Promise<void> =>
  page.evaluate(async (left) => {
    while (left--) await new Promise(requestAnimationFrame);
  }, count);

export const WATCH = `window.kept = new Map();
for (const target of [window, document, document.documentElement, document.body]) {
  const { addEventListener, removeEventListener } = target;
  const known = new Map();
  const drop = (name, run, capture) => {
    const key = name + capture;
    if (known.get(run)?.delete(key)) kept.set(name, kept.get(name) - 1);
  };
  target.addEventListener = (name, run, options) => {
    const { capture = false, once = false, signal } = typeof options === 'object' && options ? options : { capture: Boolean(options) };
    if (signal?.aborted) return;
    const isOurs = !/InjectedScript|add_form_reset_listener/.test(new Error().stack);
    const keys = known.get(run) ?? new Set();
    if (isOurs && !keys.has(name + capture)) {
      known.set(run, keys.add(name + capture));
      kept.set(name, (kept.get(name) ?? 0) + 1);
      signal?.addEventListener('abort', () => drop(name, run, capture));
      if (once) addEventListener.call(target, name, () => drop(name, run, capture), { capture, once });
    }
    addEventListener.call(target, name, run, options);
  };
  target.removeEventListener = (name, run, options) => {
    drop(name, run, typeof options === 'object' && options ? Boolean(options.capture) : Boolean(options));
    removeEventListener.call(target, name, run, options);
  };
}
window.left = () => Object.fromEntries([...kept].filter(([, count]) => count > 0));
`;
