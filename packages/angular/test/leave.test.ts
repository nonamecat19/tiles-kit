import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { bundle, compiled, load } from './harness';

const COUNT = `
  const held = new Set();
  for (const target of [document, window]) {
    const { addEventListener: add, removeEventListener: remove } = target;
    target.addEventListener = function (name, run, options) {
      const one = { target, name, run };
      held.add(one);
      options?.signal?.addEventListener('abort', () => held.delete(one));
      add.call(this, name, run, options);
    };
    target.removeEventListener = function (name, run, options) {
      for (const one of held) if (one.target === target && one.name === name && one.run === run) held.delete(one);
      remove.call(this, name, run, options);
    };
  }
  window.heard = () => [...held].map(({ name }) => name).sort();
`;

const STORIES = [
  ['wall', ['board', 'plain', 'press', 'themes'], '[data-wall][data-ready]'],
  ['controls', ['controls', 'form', 'described'], '[data-tk="field"] [data-part="error"][aria-live]'],
  ['forms', ['reactive', 'model', 'alone'], '[data-tk="tags"][data-live]'],
  ['overlays', ['overlays', 'dialogs', 'tips'], '[data-tk="dialog"], [data-tk="tooltip"]'],
  ['display', ['display', 'data'], '[data-tk="avatar"], [data-tk="bars"][data-live]'],
] as const;

const scripts = new Map<string, string>();
beforeAll(async () => {
  const entries = STORIES.map(([name]) => [name, `./${name}.client.ts`] as const);
  const plugin = compiled(...entries.map(([, entry]) => entry));
  for (const [name, entry] of entries) scripts.set(name, COUNT + (await bundle(entry, plugin)));
}, 120000);

describe.each(BROWSERS)('leaving in %s', (name) => {
  let browser: Browser;
  let usual: Promise<unknown> | undefined;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  const leave = async (story: string, file: string, ready: string) => {
    const { page, problems } = await load(browser, scripts.get(file)!, { story });
    await page.waitForSelector(ready, { state: 'attached' });
    const before = await page.evaluate('heard()');
    await page.evaluate('unmount()');
    const html = await page.evaluate(`document.getElementById('app').innerHTML`);
    const nodes = await page.locator('body [data-tk], [aria-live], style[data-tk-style]').count();
    const heard = await page.evaluate('heard()');
    await page.close();
    return { before, html, nodes, heard, problems };
  };

  test.each(STORIES.flatMap(([file, stories, ready]) => stories.map((story) => [story, file, ready] as const)))(
    '%s leaves no element, message or listener behind',
    async (story, file, ready) => {
      const { html, nodes, heard, problems } = await leave(story, file, ready);
      expect([html, nodes, problems]).toEqual(['', 0, []]);
      usual ??= leave('bare', 'wall', 'test-app').then((bare) => bare.heard);
      expect(heard).toEqual(await usual);
    },
  );

  test('the listeners of the kit are counted while it is there', async () => {
    const { before } = await leave('controls', 'controls', '[data-tk="tags"][data-live]');
    expect(before).toEqual(expect.arrayContaining(['formdata', 'reset', 'submit']));
  });
});
