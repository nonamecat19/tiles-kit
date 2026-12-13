import { expect } from 'vitest';
import { cells } from '../src/index';
import type { Board, CornerStyle, Item, LayoutName } from '../src/index';

export function check(board: Board, items: readonly Item[]): Map<string, string> {
  expect(board.missing).toEqual([]);
  expect(board.items.map((i) => i.id)).toEqual(items.map((i) => i.id));
  const seen = new Map<string, string>();
  for (const it of board.items) {
    if (it.x < 0 || it.y < 0 || it.x + it.w > board.cols || it.y + it.h > board.rows)
      throw new Error(`${it.id} is outside`);
    for (const [x, y] of cells(it)) {
      const key = `${it.x + x},${it.y + y}`;
      if (seen.has(key)) throw new Error(`${it.id} overlaps ${seen.get(key)} at ${key}`);
      if (board.at(it.x + x, it.y + y) !== it.id) throw new Error(`${it.id} is not on the board at ${key}`);
      seen.set(key, it.id);
    }
  }
  return seen;
}

export function random(seed: number): (n: number) => number {
  let q = seed;
  return (n) => (q = (q * 48271) % 2147483647) % n;
}

export const letters = (rows: readonly string[]): string[][] => rows.map((row) => [...row]);

export const LAYOUTS: LayoutName[] = ['dense', 'flow', 'columns', 'rows', 'rail'];
export const CORNER_STYLES: CornerStyle[] = ['round', 'squircle', 'bevel'];
