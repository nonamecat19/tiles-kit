import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const NAMES = [
  'GLYPHS',
  'KIND_WORDS',
  'WALL_SETTINGS',
  'barShares',
  'buttonMarks',
  'createDialogControl',
  'createDisclosureControl',
  'createFieldBinding',
  'createFloatControl',
  'createNotifyControl',
  'createTabsControl',
  'createTagsControl',
  'createTileRegistry',
  'createWallControl',
  'createWidgetControl',
  'describedBy',
  'headerScale',
  'hintId',
  'initialsOf',
  'progressLook',
  'ratingWords',
  'same',
  'snapshot',
  'splitWall',
  'tileMarks',
  'tileOptions',
];

test('dist is one script that imports without window and has the listed names', async () => {
  assert.equal(typeof globalThis.window, 'undefined');
  assert.deepEqual(Object.keys(await import('@tiles-kit/binding')).sort(), NAMES);
  const files = readdirSync(new URL('../dist/', import.meta.url));
  assert.deepEqual(
    files.filter((name) => name.endsWith('.js')),
    ['index.js'],
  );
});

test('only tiles-kit packages are imported', () => {
  const code = readFileSync(new URL('../dist/index.js', import.meta.url), 'utf8');
  const from = [...code.matchAll(/\bfrom\s*["']([^"']+)["']/g)].map((match) => match[1]);
  assert.deepEqual([...new Set(from)].sort(), ['@tiles-kit/components', '@tiles-kit/core', '@tiles-kit/core/engine']);
});

test('the types work for a consumer with either module resolution', () => {
  const tsc = fileURLToPath(new URL('../../../node_modules/.bin/tsc', import.meta.url));
  for (const config of ['tsconfig.json', 'tsconfig.node.json'])
    execFileSync(tsc, ['-p', fileURLToPath(new URL(`consumer/${config}`, import.meta.url))], { stdio: 'pipe' });
});
