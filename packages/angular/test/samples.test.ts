import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { bundle, load, samples } from '../../binding/test/harness';
import { angular } from '../compile';

const MAIN = new URL('../../../apps/docs/stories/guides/samples/angular/main.ts', import.meta.url);
const TOOLS = new URL('../../../apps/docs/stories/guides/samples/angular/tools.ts', import.meta.url);

test('the samples of the guide compile with strict templates, and the app runs', async () => {
  const compiler = angular(
    [MAIN, TOOLS].map((file) => fileURLToPath(file)),
    'test/samples.tsconfig.json',
  );
  const linker = {
    name: 'runtime-linker',
    transform: (code: string, id: string) =>
      id === fileURLToPath(MAIN) ? `import '@angular/compiler';\n${code}` : null,
  };
  const plugins = [samples('angular'), compiler, linker];
  expect(await bundle(TOOLS, { plugins })).toContain('data-wall');
  const script = await bundle(MAIN, { plugins });
  for (const name of BROWSERS) {
    const browser = await launch(name);
    try {
      const { page, problems } = await load(browser, script, { head: '', body: '<app-root></app-root>' });
      await page.waitForSelector('[data-wall][data-ready]');
      expect(await page.locator('[data-tile]').count()).toBeGreaterThan(2);
      expect(problems).toEqual([]);
    } finally {
      await browser.close();
    }
  }
}, 60000);
