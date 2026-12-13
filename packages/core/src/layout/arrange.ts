import type { Corner } from './types';
import { cells, cutList } from './cuts';
import { Grid } from './grid';
import type { Block } from './grid';

export function firstFit(free: Block[], cols: number, keepOrder: boolean): Grid {
  const grid = new Grid(cols);
  let fromX = 0;
  let fromY = 0;
  for (const block of free) {
    const shape = cells(block.guests.length ? { w: block.w, h: block.h } : block);
    let x = keepOrder ? fromX : 0;
    let y = keepOrder ? fromY : 0;
    while (x + block.w > cols || !grid.isFree(shape, x, y)) {
      x++;
      if (x + block.w > cols) {
        x = 0;
        y++;
      }
    }
    grid.putWithGuests(block, x, y);
    fromX = x + block.w;
    fromY = y;
  }
  return grid;
}

export function columns(free: Block[], cols: number): Grid {
  const grid = new Grid(cols);
  const sky = new Array<number>(cols).fill(0);
  for (const block of free) {
    let bestX = 0;
    let bestY = Infinity;
    for (let x = 0; x + block.w <= cols; x++) {
      const y = Math.max(...sky.slice(x, x + block.w));
      if (y < bestY) {
        bestY = y;
        bestX = x;
      }
    }
    grid.putWithGuests(block, bestX, bestY);
    sky.fill(bestY + block.h, bestX, bestX + block.w);
  }
  return grid;
}

export function rows(free: Block[], cols: number): Grid {
  const grid = new Grid(cols);
  let row: Block[] = [];
  let used = 0;
  let y = 0;
  const flush = () => {
    if (!row.length) return;
    const h = Math.max(...row.map((block) => block.h));
    for (let i = 0; used < cols; i = (i + 1) % row.length, used++) row[i]!.w++;
    let x = 0;
    for (const block of row) {
      block.h = h;
      grid.putWithGuests(block, x, y);
      x += block.w;
    }
    y += h;
    row = [];
    used = 0;
  };
  for (const block of free) {
    if (used + block.w > cols) flush();
    row.push(block);
    used += block.w;
  }
  flush();
  return grid;
}

const MIRROR: Readonly<Record<Corner, Corner>> = { tl: 'tl', br: 'br', tr: 'bl', bl: 'tr' };

function flip(block: Block): void {
  [block.w, block.h] = [block.h, block.w];
  [block.x, block.y] = [block.y, block.x];
  block.cut = Object.fromEntries(cutList(block.cut).map(([c, { w, h }]) => [MIRROR[c], { w: h, h: w }]));
  for (const guest of block.guests) guest.corner = MIRROR[guest.corner];
}

export function rail(blocks: Block[], free: Block[], height: number): Grid {
  blocks.forEach(flip);
  const turned = firstFit(free, height, false);
  blocks.forEach(flip);
  const grid = new Grid(Math.max(1, turned.rows));
  for (const block of blocks) grid.put(block, block.x, block.y);
  grid.rows = height;
  return grid;
}

export function grow(grid: Grid, blocks: Block[]): void {
  const isOpen = (x: number, y: number) => x < grid.cols && y < grid.rows && grid.at(x, y) === undefined;
  const hasRight = (block: Block) => {
    for (let i = 0; i < block.h; i++) if (!isOpen(block.x + block.w, block.y + i)) return false;
    return true;
  };
  const hasBelow = (block: Block) => {
    for (let i = 0; i < block.w; i++) if (!isOpen(block.x + i, block.y + block.h)) return false;
    return true;
  };
  for (const block of blocks) {
    if (!block.set || block.host !== undefined) continue;
    const { tr, br, bl } = block.cut;
    while (!tr && !br && hasRight(block)) {
      block.w++;
      grid.put(block, block.x, block.y);
    }
    while (!bl && !br && hasBelow(block)) {
      block.h++;
      grid.put(block, block.x, block.y);
    }
  }
}
