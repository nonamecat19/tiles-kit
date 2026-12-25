import { svelte } from '@sveltejs/vite-plugin-svelte';
import { expect, test } from 'vitest';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { bundle, load, samples } from '../../binding/test/harness';

const compile = (file: string) =>
  bundle(new URL(file, import.meta.url), { plugins: [samples('svelte'), svelte({ configFile: false })] });

test.each(BROWSERS)('the app of the guide runs in %s', async (name) => {
  const script = await compile('../../../apps/docs/stories/guides/samples/svelte/main.ts');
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
  expect(await compile('../../../apps/docs/stories/guides/samples/svelte/Tools.svelte')).toContain('data-wall');
});
