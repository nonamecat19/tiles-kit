import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const dist = new URL('../dist/', import.meta.url);
const items = [{ id: 'a', w: 2, h: 1 }];

test('ESM entries import without window', async () => {
  assert.equal(typeof globalThis.window, 'undefined');
  for (const name of ['@tiles-kit/core', '@tiles-kit/core/pure']) {
    const core = await import(name);
    assert.equal(core.pack(items, 4).rows, 1);
  }
});

test('IIFE exposes a global TilesKit', () => {
  const context = {};
  vm.runInNewContext(readFileSync(new URL('tiles-kit.iife.js', dist), 'utf8') + ';this.K = TilesKit', context);
  assert.equal(context.K.pack(items, 4).rows, 1);
});

test('types are emitted for both entries', () => {
  const files = readdirSync(new URL('types/', dist));
  assert.ok(files.includes('index.d.ts') && files.includes('pure.d.ts'));
});
