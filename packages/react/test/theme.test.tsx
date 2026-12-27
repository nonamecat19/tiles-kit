import { PassThrough } from 'node:stream';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Browser } from 'playwright-core';
import { renderToPipeableStream } from 'react-dom/server';
import { compileTheme, masonry } from '@tiles-kit/themes';
import { BROWSERS, launch } from '../../components/test/browser.helpers';
import { Theme } from '../src/index';
import { bundle, load, render } from './harness';
import { Scene } from './scenes';

let script = '';
beforeAll(async () => {
  script = await bundle('./scenes.client.tsx');
}, 60000);

test('the server writes each style once, outside the themed element', () => {
  const { head, body } = render(<Scene name="themes" strict />);
  const { scope, styles } = compileTheme(masonry);
  expect(head).toContain(styles[0].css);
  expect(head.split(styles[1].css)).toHaveLength(2);
  expect(body).not.toContain('<style');
  expect(body).toContain(`id="one" data-theme="${scope}" data-mode="light" data-page=""`);
  expect(body).toContain(`id="two" data-theme="${scope}" data-mode="dark"></div>`);
});

test('a stream puts the style nonce on the styles', async () => {
  const errors: unknown[] = [];
  const html = await new Promise<string>((done, fail) => {
    const out = new PassThrough();
    let text = '';
    out.on('data', (part) => (text += String(part)));
    out.on('end', () => done(text));
    const { pipe } = renderToPipeableStream(
      <html>
        <head>
          <title>t</title>
        </head>
        <body>
          <Theme theme={masonry} nonce="abc" />
        </body>
      </html>,
      {
        nonce: { script: 'abc', style: 'abc' },
        onAllReady: () => pipe(out),
        onError: (error) => void errors.push(error),
        onShellError: fail,
      },
    );
  });
  const tags = html.match(/<style[^>]*>/g)!;
  expect(tags.length).toBeGreaterThan(0);
  for (const tag of tags) expect(tag).toContain('nonce="abc"');
  expect(html).not.toMatch(/<div[^>]*nonce/);
  expect(errors).toEqual([]);
});

describe.each(BROWSERS)('Theme in %s', (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await launch(name);
  }, 60000);
  afterAll(() => browser.close());

  test('two themes on a page, a changed theme under the same name', async () => {
    const story = 'themes';
    const { page, problems } = await load(browser, script, render(<Scene name={story} strict />), {
      data: { story, strict: 'true' },
    });
    await page.waitForSelector('[data-wall][data-ready]');
    const sheets = () =>
      page.evaluate(`[...document.querySelectorAll('style')].map((s) => s.textContent).filter((t) => t.includes('-'))`);
    const twice = async () => {
      const own = ((await sheets()) as string[]).flatMap((text) => text.match(/\[data-theme="[a-z]+-\w+"\]\{/g) ?? []);
      return own.length - new Set(own).size;
    };
    const ink = (id: string) =>
      page.evaluate(`getComputedStyle(document.getElementById('${id}')).getPropertyValue('--tk-ground')`);
    const gap = () => page.evaluate('info.gap');
    expect(await ink('one')).toBe(masonry.page.ground);
    expect(new Set([await ink('one'), await ink('two'), await ink('three')]).size).toBe(3);
    expect(await ink('four')).toBe(await ink('one'));
    expect(
      await page.evaluate(`getComputedStyle(document.getElementById('one')).minHeight === innerHeight + 'px'`),
    ).toBe(true);
    const before = await page.locator('#one').getAttribute('data-theme');
    const wide = await gap();
    expect(wide).toBe(masonry.wall?.gap);
    await page.evaluate(`set({ first: 'spaced' })`);
    await expect.poll(gap).toBe(33);
    expect(await page.locator('#one').getAttribute('data-theme')).toMatch(/^masonry-/);
    expect(await page.locator('#one').getAttribute('data-theme')).not.toBe(before);
    expect(await ink('one')).toBe(masonry.page.ground);
    await page.evaluate(`set({ first: 'masonry' })`);
    await expect.poll(gap).toBe(wide);
    expect(await twice()).toBe(0);
    expect(problems).toEqual([]);
    await page.close();
  });
});
