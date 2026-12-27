import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { build } from 'vite';

const dist = new URL('../dist/', import.meta.url);
const NAMES = [
  'TONES',
  'bars',
  'dialog',
  'donut',
  'donutView',
  'field',
  'file',
  'menu',
  'mount',
  'notifications',
  'popover',
  'progress',
  'progressView',
  'range',
  'rangeView',
  'search',
  'slider',
  'sliderView',
  'stepper',
  'tabs',
  'tags',
  'textarea',
  'tooltip',
];

test('the ESM entry imports without window and has the listed names', async () => {
  assert.equal(typeof globalThis.window, 'undefined');
  const all = await import('@tiles-kit/components');
  assert.deepEqual(Object.keys(all).sort(), NAMES);
  assert.equal(all.sliderView({ value: 50 }).share, 0.5);
  assert.deepEqual(
    readdirSync(dist).filter((name) => name.endsWith('.js')),
    ['index.js', 'tiles-kit-components.iife.js'],
  );
});

test('the IIFE exposes the same names', () => {
  const context = {};
  const code = readFileSync(new URL('tiles-kit-components.iife.js', dist), 'utf8');
  vm.runInNewContext(`${code};this.K = TilesKitComponents`, context);
  assert.deepEqual(Object.keys(context.K).sort(), NAMES);
});

test('types are emitted', () => {
  const types = readdirSync(new URL('types/', dist), { recursive: true });
  assert.ok(types.includes('index.d.ts') && types.includes('mount.d.ts'));
});

test('a bundle with only slider holds no other widget', async () => {
  const entry = fileURLToPath(new URL('entry.js', dist));
  const bundle = async (code) => {
    const out = await build({
      configFile: false,
      logLevel: 'silent',
      resolve: {
        alias: [{ find: /^@tiles-kit\/components$/, replacement: fileURLToPath(new URL('index.js', dist)) }],
      },
      plugins: [
        { name: 'entry', resolveId: (id) => (id === entry ? id : null), load: (id) => (id === entry ? code : null) },
      ],
      build: {
        write: false,
        lib: { entry, formats: ['es'], fileName: () => 'out.js' },
        rolldownOptions: { external: [/^@tiles-kit\/core/] },
      },
    });
    return (Array.isArray(out) ? out[0] : out).output[0].code;
  };
  const one = await bundle(`export { slider } from '@tiles-kit/components';`);
  const two = await bundle(`export { notifications, bars } from '@tiles-kit/components';`);
  assert.match(one, /--_v/);
  assert.doesNotMatch(one, /name: ?["'`](tabs|dialog|tooltip|progress|field|textarea)["'`]/);
  for (const mark of [/bottom-end/, /--tk-zero/]) {
    assert.doesNotMatch(one, mark);
    assert.match(two, mark);
  }
});

test('the types work for a consumer with either module resolution', () => {
  const tsc = fileURLToPath(new URL('../../../node_modules/.bin/tsc', import.meta.url));
  for (const config of ['tsconfig.json', 'tsconfig.node.json'])
    execFileSync(tsc, ['-p', fileURLToPath(new URL(`consumer/${config}`, import.meta.url))], { stdio: 'pipe' });
});
