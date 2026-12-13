import type { Corner, Cuts } from './types';
import { cells, isLeft, isTop } from './cuts';

export interface Block {
  id: string;
  w: number;
  h: number;
  cut: Cuts;
  slot: string | undefined;
  area: string | undefined;
  x: number;
  y: number;
  set: boolean;
  host: string | undefined;
  guests: { block: Block; corner: Corner }[];
}

export class Grid {
  rows = 0;
  private readonly taken = new Map<number, string>();
  constructor(readonly cols: number) {}

  at(x: number, y: number): string | undefined {
    return x < 0 || y < 0 || x >= this.cols ? undefined : this.taken.get(y * this.cols + x);
  }

  isFree(shape: readonly (readonly [number, number])[], x: number, y: number): boolean {
    for (const cell of shape) if (this.at(x + cell[0], y + cell[1]) !== undefined) return false;
    return true;
  }

  put(block: Block, x: number, y: number): void {
    block.x = x;
    block.y = y;
    block.set = true;
    for (const [cx, cy] of cells(block)) this.taken.set((y + cy) * this.cols + x + cx, block.id);
    this.rows = Math.max(this.rows, y + block.h);
  }

  putWithGuests(host: Block, x: number, y: number): void {
    this.put(host, x, y);
    for (const { block, corner } of host.guests) {
      const { w, h } = host.cut[corner]!;
      block.w = w;
      block.h = h;
      this.put(block, x + (isLeft(corner) ? 0 : host.w - w), y + (isTop(corner) ? 0 : host.h - h));
    }
  }
}
