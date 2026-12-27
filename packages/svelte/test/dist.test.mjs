import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { build } from 'vite';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const css = (name) => readFileSync(fileURLToPath(import.meta.resolve(`@tiles-kit/${name}/css`)), 'utf8');
const NAMES =
  'Avatar Badge Bars Button Card Checkbox Chip Choices Confirm Dialog DialogClose Disclosure Divider Donut Dot Empty Field FileInput Header Input Kbd List ListRow ListTask Loading Menu MenuCheck MenuGroup MenuItem MenuRadio Notice Notifications Popover Progress Radio Range Rating Ring Search Select Skeleton Slider Spinner Stat Stepper Switch Tabs Tags Textarea Theme Tile Tooltip Wall useNotifications'.split(
    ' ',
  );

const SCRIPT = /\bfrom\s*['"](\.[^'"]+)['"]/g;

async function bundle(ssr) {
  const entry = fileURLToPath(new URL('../dist/src/index.js', import.meta.url));
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [svelte({ configFile: false })],
    build: {
      write: false,
      ssr,
      lib: { entry, formats: ['es'] },
      rolldownOptions: { external: [/^@tiles-kit\//, /^svelte/] },
    },
  });
  return (Array.isArray(out) ? out[0] : out).output[0];
}

test('dist compiles for the browser and for the server and has the listed names', async () => {
  for (const ssr of [false, true]) assert.deepEqual((await bundle(ssr)).exports.sort(), NAMES);
});

test('every relative import in dist names a file', () => {
  const root = new URL('../dist/src/', import.meta.url);
  const files = readdirSync(root, { recursive: true }).filter((name) => /\.(js|svelte)$/.test(name));
  assert.ok(files.length > 1);
  for (const name of files)
    for (const [, path] of readFileSync(new URL(name, root), 'utf8').matchAll(SCRIPT))
      assert.ok(existsSync(new URL(path, new URL(name, root))), `${name}: ${path}`);
});

test('svelte.css is the core styles followed by the component styles', () => {
  assert.equal(read('../dist/svelte.css'), css('core') + css('components'));
  assert.equal(import.meta.resolve('@tiles-kit/svelte/css'), new URL('../dist/svelte.css', import.meta.url).href);
  assert.equal(read('../dist/css.d.ts'), 'export {};\n');
});

test('the types work for a consumer with either module resolution', () => {
  const check = fileURLToPath(new URL('../node_modules/.bin/svelte-check', import.meta.url));
  const cwd = fileURLToPath(new URL('consumer/', import.meta.url));
  for (const config of ['tsconfig.json', 'tsconfig.node.json'])
    execFileSync(check, ['--tsconfig', config], { cwd, stdio: 'pipe' });
});
