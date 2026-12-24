import { realpathSync } from 'node:fs';
import { createSSRApp } from 'vue';
import type { Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { bundle as bundleWith } from '../../binding/test/harness';
import type { Markup } from '../../binding/test/harness';

export { load, press } from '../../binding/test/harness';
export type { Markup, Opened } from '../../binding/test/harness';

export const FLAGS = {
  __VUE_OPTIONS_API__: 'true',
  __VUE_PROD_DEVTOOLS__: 'false',
  __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true',
};

export const bundle = (entry: string): Promise<string> =>
  bundleWith(new URL(entry, import.meta.url), { define: FLAGS });

export const bundleTemplates = (entry: string): Promise<string> =>
  bundleWith(new URL(entry, import.meta.url), {
    define: FLAGS,
    plugins: [
      {
        name: 'vue-with-compiler',
        enforce: 'pre',
        resolveId: (id) =>
          id === 'vue' ? realpathSync(new URL('../node_modules/vue/dist/vue.esm-bundler.js', import.meta.url)) : null,
      },
    ],
  });

export async function render(app: Component, props: Record<string, unknown> = {}): Promise<Markup> {
  const said: string[] = [];
  const server = createSSRApp(app, props);
  server.config.warnHandler = (text) => void said.push(text);
  const body = await renderToString(server);
  if (said.length) throw new Error(said.join('\n'));
  return { head: '', body };
}
