import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import '@angular/compiler';
import { ConsoleLogger, LogLevel, NodeJSFileSystem } from '@angular/compiler-cli';
import { createEs2015LinkerPlugin } from '@angular/compiler-cli/linker/babel';
import { chromium } from 'playwright-core';
import { build } from 'vite';
import { angular } from '../compile.ts';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const css = (name) => readFileSync(fileURLToPath(import.meta.resolve(`@tiles-kit/${name}/css`)), 'utf8');
const NAMES =
  'Avatar Badge Bars Button Card Checkbox Chip Choice Choices Confirm Dialog DialogClose Disclosure Divider Donut Dot Empty Field FileInput Header Input InputBox Kbd List ListRow ListTask Loading Menu MenuCheck MenuGroup MenuItem MenuRadio Notice Notifications Popover Progress Radio Range Rating Ring Search Select Skeleton Slider Spinner Stat Stepper Switch Tabs Tags Textarea Theme Tile Tooltip TooltipFor TriggerFor Wall injectNotifications'.split(
    ' ',
  );

test('dist is one script that imports without window and has the listed names', async () => {
  assert.equal(typeof globalThis.window, 'undefined');
  assert.deepEqual(Object.keys(await import('@tiles-kit/angular')).sort(), NAMES);
  const files = readdirSync(new URL('../dist/', import.meta.url));
  assert.deepEqual(
    files.filter((name) => name.endsWith('.js')),
    ['index.js'],
  );
});

test('angular.css is the core styles followed by the component styles', () => {
  assert.equal(read('../dist/angular.css'), css('core') + css('components'));
  assert.equal(import.meta.resolve('@tiles-kit/angular/css'), new URL('../dist/angular.css', import.meta.url).href);
  assert.equal(read('../dist/css.d.ts'), 'export {};\n');
});

const ngc = (config) =>
  execFileSync(
    fileURLToPath(new URL('../node_modules/.bin/ngc', import.meta.url)),
    ['-p', fileURLToPath(new URL(`consumer/${config}`, import.meta.url)), '--noEmit'],
    { stdio: 'pipe' },
  );

test('the types and the templates work for a consumer with either module resolution', () => {
  for (const config of ['tsconfig.json', 'tsconfig.node.json']) ngc(config);
  assert.throws(
    () => ngc('tsconfig.wrong.json'),
    (error) => {
      const text = String(error.stderr) + String(error.stdout);
      for (const word of [
        /"cold"/,
        /"wide"/,
        /'number' is not assignable to type 'string'/,
        /NG8008/,
        /"yes"/,
        /ThemeDefinition/,
      ])
        assert.match(text, word);
      return true;
    },
  );
});

test('dist is compiled for any Angular of the same line', () => {
  assert.match(read('../dist/index.js'), /ɵɵngDeclare/);
  assert.doesNotMatch(read('../dist/index.js'), /ɵɵdefine/);
});

const { transformAsync } = await import(
  createRequire(fileURLToPath(import.meta.resolve('@angular/compiler-cli'))).resolve('@babel/core')
);

const linker = (linked) => ({
  name: 'link',
  async transform(code, id) {
    if (!code.includes('ɵɵngDeclare')) return null;
    linked.push(id);
    const plugin = createEs2015LinkerPlugin({
      fileSystem: new NodeJSFileSystem(),
      logger: new ConsoleLogger(LogLevel.error),
      linkerJitMode: false,
      sourceMapping: false,
    });
    const done = await transformAsync(code, {
      filename: id,
      configFile: false,
      babelrc: false,
      compact: false,
      plugins: [plugin],
    });
    return { code: done.code, map: null };
  },
});

test('an app built ahead of time and linked runs in a browser without the compiler', async () => {
  const linked = [];
  const { output } = [
    await build({
      configFile: false,
      logLevel: 'silent',
      mode: 'development',
      plugins: [angular('test/consumer/app.ts', 'test/consumer/tsconfig.json'), linker(linked)],
      build: {
        write: false,
        minify: false,
        target: 'es2022',
        lib: {
          entry: fileURLToPath(new URL('consumer/app.ts', import.meta.url)),
          name: 'App',
          formats: ['iife'],
          fileName: () => 'app.js',
        },
      },
    }),
  ].flat()[0];
  const { code, moduleIds } = output[0];
  assert.ok(moduleIds.includes(fileURLToPath(new URL('../dist/index.js', import.meta.url))));
  assert.ok(linked.some((id) => id.endsWith('/packages/angular/dist/index.js')));
  assert.deepEqual(
    moduleIds.filter((id) => /@angular[/+]compiler\//.test(id)),
    [],
  );
  assert.doesNotMatch(code, /ɵɵngDeclare\w+\(\{/);

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const problems = [];
    page.on('console', (one) => ['error', 'warning'].includes(one.type()) && problems.push(one.text()));
    page.on('pageerror', (error) => problems.push(String(error)));
    await page.setContent(
      `<!doctype html><title>t</title><style>${read('../dist/angular.css')}</style><body><app-root></app-root></body>`,
    );
    await page.addScriptTag({ content: code });
    await page.waitForSelector('[data-wall][data-ready]');
    await page.locator('[data-tile="a"]').focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(`document.querySelector('[data-tile]').dataset.tile === 'b'`);
    await page.getByLabel('From').press('ArrowRight');
    await page.getByLabel('2 of 5').click();
    await page.getByRole('textbox', { name: 'Skills' }).fill('Zig,');
    await page.getByLabel('Volume').press('End');
    await page.getByLabel('Increase').click();
    await page.getByLabel('Note').fill('ten chars!');
    const wanted = { pay: [11, 90], stars: 2, skills: ['Go', 'Zig'], volume: 100, guests: 3, note: 'ten chars!' };
    await page.waitForFunction(
      `JSON.stringify(JSON.parse(document.getElementById('value').textContent)) === ${JSON.stringify(JSON.stringify(wanted))}`,
    );
    assert.equal(await page.locator('[data-part="count"]').textContent(), '1 character too many');
    await page.getByText('Pick more').waitFor();
    await page.keyboard.press('Tab');
    await page.locator('[data-part="error"]', { hasText: 'too many' }).waitFor();
    await page.getByRole('button', { name: 'Open' }).click();
    await page.getByRole('dialog', { name: 'Box' }).waitFor();
    await page.getByRole('button', { name: 'Close' }).click();
    await page.getByRole('button', { name: 'Send' }).click();
    await page.locator('[data-tk="notification"]', { hasText: 'Sent' }).waitFor();
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
  }
});
