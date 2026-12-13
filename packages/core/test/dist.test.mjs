import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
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

test('ESM entries import without window', async () => {
  assert.equal(typeof globalThis.window, 'undefined');
  const core = await import('@tile-kit/core');
  const engine = await import('@tile-kit/core/engine');
  assert.deepEqual(Object.keys(core).sort(), NAMES);
  assert.equal(engine.pack(items, 4).rows, 1);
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

test('IIFE exposes a global TileKit', () => {
  const context = {};
  vm.runInNewContext(readFileSync(new URL('tile-kit.iife.js', dist), 'utf8') + ';this.K = TileKit', context);
  assert.deepEqual(Object.keys(context.K).sort(), NAMES);
  assert.equal(context.K.columnsFor(600), 6);
});

test('types are emitted for both entries', () => {
  const files = readdirSync(new URL('types/', dist));
  assert.ok(files.includes('index.d.ts') && files.includes('engine.d.ts'));
});
