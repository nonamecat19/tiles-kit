import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const dist = new URL('../dist/', import.meta.url);
const items = [{ id: 'a', w: 2, h: 1 }];
const NAMES = [
  'BREAKS',
  'CHOICES',
  'DEFAULTS',
  'LABELS',
  'WALL_OPTIONS',
  'WallError',
  'calm',
  'columnsFor',
  'scene',
  'wall',
];
const ENGINE =
  'BREAKS CHOICES CORNERS DEFAULTS adopt advance applyDrag cells columnsFor createModel createMotion dragTo drop frames hitTile jointRadius layouts lead load mark offset openTile outline pack pickUp plan pressKey reorder resize resolveSettings retarget save seatRadius select setEditing sizeFor spring step tiltTo'.split(
    ' ',
  );
const SHARED =
  '_LayoutError _SETTING_NAMES _createPlanner _isCount _isSetting _isSize _movingTiles _parseSetting _shiftPath _syncOrder'.split(
    ' ',
  );

test('ESM entries import without window', async () => {
  assert.equal(typeof globalThis.window, 'undefined');
  const core = await import('@tiles-kit/core');
  const engine = await import('@tiles-kit/core/engine');
  assert.deepEqual(Object.keys(core).sort(), NAMES);
  assert.equal(engine.pack(items, 4).rows, 1);
  assert.deepEqual(Object.keys(engine).sort(), [...ENGINE, ...SHARED].sort());
  for (const name of ['BREAKS', 'CHOICES', 'DEFAULTS', 'columnsFor']) assert.equal(core[name], engine[name]);
});

test('the ESM build is exactly two files', () => {
  assert.deepEqual(
    readdirSync(dist)
      .filter((name) => name.endsWith('.js') && !name.endsWith('.iife.js'))
      .sort(),
    ['engine.js', 'index.js'],
  );
});

test('IIFE exposes a global TilesKit', () => {
  const context = {};
  vm.runInNewContext(readFileSync(new URL('tiles-kit.iife.js', dist), 'utf8') + ';this.K = TilesKit', context);
  assert.deepEqual(Object.keys(context.K).sort(), NAMES);
  assert.equal(context.K.columnsFor(600), 6);
});

test('types are emitted for both entries', () => {
  const files = readdirSync(new URL('types/', dist));
  assert.ok(files.includes('index.d.ts') && files.includes('engine.d.ts'));
});

test('the types work for a consumer with either module resolution', () => {
  const tsc = fileURLToPath(new URL('../../../node_modules/.bin/tsc', import.meta.url));
  for (const config of ['tsconfig.json', 'tsconfig.node.json'])
    execFileSync(tsc, ['-p', fileURLToPath(new URL(`consumer/${config}`, import.meta.url))], { stdio: 'pipe' });
});
