import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from 'playwright-core';
import { build } from 'vite';
import { compileScript, parse } from 'vue/compiler-sfc';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const css = (name) => readFileSync(fileURLToPath(import.meta.resolve(`@tiles-kit/${name}/css`)), 'utf8');
const NAMES =
  'Avatar Badge Bars Button Card Checkbox Chip Choices Confirm Dialog DialogClose Disclosure Divider Donut Dot Empty Field FileInput Header Input Kbd List ListRow ListTask Loading Menu MenuCheck MenuGroup MenuItem MenuRadio Notice Notifications Popover Progress Radio Range Rating Ring Search Select Skeleton Slider Spinner Stat Stepper Switch Tabs Tags Textarea Theme Tile Tooltip Wall useNotifications'.split(
    ' ',
  );

test('dist is one script that imports without window and has the listed names', async () => {
  assert.equal(typeof globalThis.window, 'undefined');
  assert.deepEqual(Object.keys(await import('@tiles-kit/vue')).sort(), NAMES);
  const files = readdirSync(new URL('../dist/', import.meta.url));
  assert.deepEqual(
    files.filter((name) => name.endsWith('.js')),
    ['index.js'],
  );
  const script = read('../dist/index.js');
  for (const name of ['vue', '@tiles-kit/binding', '@tiles-kit/themes'])
    assert.match(script, new RegExp(`from\\s*["']${name}["']`));
});

test('vue.css is the core styles followed by the component styles', () => {
  assert.equal(read('../dist/vue.css'), css('core') + css('components'));
  assert.equal(import.meta.resolve('@tiles-kit/vue/css'), new URL('../dist/vue.css', import.meta.url).href);
  assert.equal(read('../dist/css.d.ts'), 'export {};\n');
});

test('the types work for a consumer with either module resolution', () => {
  const tsc = fileURLToPath(new URL('../../../node_modules/.bin/tsc', import.meta.url));
  for (const config of ['tsconfig.json', 'tsconfig.node.json'])
    execFileSync(tsc, ['-p', fileURLToPath(new URL(`consumer/${config}`, import.meta.url))], { stdio: 'pipe' });
});

async function bundleApp(mode) {
  const entry = fileURLToPath(new URL('consumer/start.js', import.meta.url));
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    mode,
    define: {
      'process.env.NODE_ENV': JSON.stringify(mode),
      __VUE_OPTIONS_API__: 'false',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
    plugins: [
      {
        name: 'single-file-components',
        enforce: 'pre',
        transform(source, id) {
          if (!id.endsWith('.vue')) return null;
          const { descriptor, errors } = parse(source, { filename: id });
          assert.deepEqual(errors, []);
          const { content } = compileScript(descriptor, {
            id: 'app',
            isProd: mode === 'production',
            inlineTemplate: true,
          });
          return { code: content, moduleType: 'ts', map: null };
        },
      },
    ],
    build: { write: false, minify: false, lib: { entry, name: 'App', formats: ['iife'] } },
  });
  return (Array.isArray(out) ? out[0] : out).output[0].code;
}

for (const mode of ['development', 'production'])
  test(`a single-file component with v-model runs on dist, ${mode}`, { timeout: 120_000 }, async (t) => {
    const script = await bundleApp(mode);
    for (const kind of [chromium, firefox]) {
      const browser = await kind.launch();
      t.after(() => browser.close());
      const page = await browser.newPage({ viewport: { width: 900, height: 900 }, reducedMotion: 'reduce' });
      const problems = [];
      page.on('console', (message) => ['error', 'warning'].includes(message.type()) && problems.push(message.text()));
      page.on('pageerror', (error) => problems.push(String(error)));
      await page.setContent(
        `<!doctype html><title>t</title><style>${read('../dist/vue.css')}</style><div id="app"></div>`,
      );
      await page.addScriptTag({ content: script });
      await page.waitForSelector('[data-wall][data-ready]');
      const becomes = async (expected) => {
        const read = `document.getElementById('state').textContent`;
        const reached = ([wanted, now]) =>
          Object.entries(wanted).every(([key, value]) => JSON.stringify(now[key]) === JSON.stringify(value));
        const wait = `(${reached})([${JSON.stringify(expected)}, JSON.parse(${read})])`;
        await page.waitForFunction(wait, undefined, { timeout: 10_000 }).catch(() => {});
        const now = JSON.parse(await page.evaluate(read));
        assert.deepEqual(Object.fromEntries(Object.keys(expected).map((key) => [key, now[key]])), expected);
      };
      const press = (name) => page.getByRole('button', { name, exact: true }).click();
      const field = (name) => page.getByLabel(name, { exact: true });

      await page.locator('[data-tile="clock"]').focus();
      await page.keyboard.press('ArrowRight');
      await becomes({ order: ['mail', 'clock', 'map'] });
      assert.equal(await page.evaluate('document.activeElement.dataset.tile'), 'clock');
      await page.keyboard.press('Shift+ArrowRight');
      await becomes({ sizes: { clock: { w: 3, h: 1 } } });
      await press('Open map');
      await becomes({ opened: 'map' });
      await page.locator('[data-tile="map"]').press('Escape');
      await becomes({ opened: null });

      await field('Name').fill(' Eve ');
      await field('Age').fill('41');
      await field('Note').fill('new');
      await field('Room').selectOption('attic');
      await field('Level').press('End');
      await page.getByRole('slider', { name: 'From' }).press('ArrowRight');
      await field('Guests').press('ArrowUp');
      await field('Query').fill('walls');
      await page.getByRole('radio', { name: /^5/ }).check({ force: true });
      await field('Skills').fill('CSS');
      await field('Skills').press('Enter');
      for (const name of ['All', 'milk', 'Snap', 'wide']) await page.getByText(name, { exact: true }).click();
      await becomes({
        name: 'Eve',
        age: 41,
        note: 'new',
        room: 'attic',
        level: 100,
        pay: [21, 80],
        guests: 3,
        query: 'walls',
        stars: 5,
        skills: ['Vue', 'CSS'],
        all: true,
        picked: ['tea', 'milk'],
        seam: 'wide',
        snap: true,
      });

      await press('Refill');
      await becomes({ order: ['map', 'clock', 'mail'], skills: ['Vue', 'CSS', 'Svelte'] });
      assert.deepEqual(
        await Promise.all(['Name', 'Note', 'Room', 'Level', 'Query'].map((name) => field(name).inputValue())),
        ['Bob', 'more', 'attic', '60', ''],
      );
      assert.equal(await page.locator('[data-tk="tags"] [data-part="tag"]').count(), 3);
      const tiles = `[...document.querySelectorAll('[data-wall]>[data-tile]')].map((e) => e.dataset.tile).join()`;
      assert.equal(await page.evaluate(tiles), 'map,clock,mail');

      const more = page.getByRole('button', { name: 'More', exact: true });
      const seen = () => Promise.all([field('Note'), field('Level'), more].map((one) => one.isVisible()));
      assert.deepEqual(await seen(), [true, true, true]);
      await press('Toggle');
      assert.deepEqual(await seen(), [false, false, false]);
      await press('Toggle');
      assert.deepEqual(await seen(), [true, true, true]);

      await more.click();
      await page.getByRole('menuitem', { name: 'Rename' }).click();
      await page.getByRole('dialog', { name: 'Box' }).waitFor();
      await press('Close');
      await page.getByRole('dialog', { name: 'Box' }).waitFor({ state: 'hidden' });
      assert.deepEqual(problems, []);
    }
  });
