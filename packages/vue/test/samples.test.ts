import type { Plugin } from 'vite';
import { expect, test } from 'vitest';
import { compileScript, parse } from 'vue/compiler-sfc';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { bundle, load, samples } from '../../binding/test/harness';
import { FLAGS } from './harness';

const components: Plugin = {
  name: 'single-file-components',
  enforce: 'pre',
  transform(source, id) {
    if (!id.endsWith('.vue')) return null;
    const { descriptor, errors } = parse(source, { filename: id });
    expect(errors).toEqual([]);
    const { content } = compileScript(descriptor, { id: 'app', inlineTemplate: true });
    return { code: content, moduleType: 'ts', map: null };
  },
};
const compile = (file: string) =>
  bundle(new URL(file, import.meta.url), { define: FLAGS, plugins: [samples('vue'), components] });

test.each(BROWSERS)('the app of the guide runs in %s', async (name) => {
  const script = await compile('../../../apps/docs/stories/guides/samples/vue/main.ts');
  const browser = await launch(name);
  try {
    const { page, problems } = await load(browser, script, { head: '', body: '' });
    await page.waitForSelector('[data-wall][data-ready]');
    expect(await page.locator('[data-tile]').count()).toBeGreaterThan(2);
    expect(problems).toEqual([]);
  } finally {
    await browser.close();
  }
});

test('the other sample of the guide compiles', async () => {
  expect(await compile('../../../apps/docs/stories/guides/samples/vue/Tools.vue')).toContain('data-wall');
});
