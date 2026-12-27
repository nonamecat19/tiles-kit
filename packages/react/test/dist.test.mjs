import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const css = (name) => readFileSync(fileURLToPath(import.meta.resolve(`@tiles-kit/${name}/css`)), 'utf8');
const NAMES =
  'Avatar Badge Bars Button Card Checkbox Chip Choices Confirm Dialog DialogClose Disclosure Divider Donut Dot Empty Field FileInput Header Input Kbd List ListRow ListTask Loading Menu MenuCheck MenuGroup MenuItem MenuRadio Notice Notifications Popover Progress Radio Range Rating Ring Search Select Skeleton Slider Spinner Stat Stepper Switch Tabs Tags Textarea Tile Tooltip Wall useNotifications'.split(
    ' ',
  );

test('dist holds two scripts, only the client one has the directive', () => {
  const files = readdirSync(new URL('../dist/', import.meta.url));
  assert.deepEqual(
    files.filter((name) => name.endsWith('.js')),
    ['client.js', 'index.js'],
  );
  const [index, client] = [read('../dist/index.js'), read('../dist/client.js')];
  assert.match(client, /^["']use client["'];/);
  assert.doesNotMatch(index, /use client/);
  assert.match(index, /from\s*["']\.\/client\.js["']/);
  assert.match(index, /@tiles-kit\/themes/);
  assert.doesNotMatch(client, /@tiles-kit\/themes|compileTheme/);
});

test('both entries import without window and have the listed names', async () => {
  assert.equal(typeof globalThis.window, 'undefined');
  assert.deepEqual(Object.keys(await import('@tiles-kit/react')).sort(), [...NAMES, 'Theme'].sort());
  assert.deepEqual(Object.keys(await import('../dist/client.js')).sort(), [...NAMES].sort());
});

test('react.css is the core styles followed by the component styles', () => {
  assert.equal(read('../dist/react.css'), css('core') + css('components'));
  assert.equal(import.meta.resolve('@tiles-kit/react/css'), new URL('../dist/react.css', import.meta.url).href);
  assert.equal(read('../dist/css.d.ts'), 'export {};\n');
});

test('the types work for a consumer with either module resolution', () => {
  const tsc = fileURLToPath(new URL('../../../node_modules/.bin/tsc', import.meta.url));
  for (const config of ['tsconfig.json', 'tsconfig.node.json'])
    execFileSync(tsc, ['-p', fileURLToPath(new URL(`consumer/${config}`, import.meta.url))], { stdio: 'pipe' });
});
