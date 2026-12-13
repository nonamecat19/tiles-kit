import type { LayoutName } from '../settings';
import { placeAreas } from './areas';
import { columns, firstFit, grow, rail, rows } from './arrange';
import { cleanCuts, whole } from './cuts';
import type { Block, Grid } from './grid';
import { seatGuests } from './guests';
import type { Board, Item, PackOptions, Placed } from './types';

function createBlock(item: Item, maxW: number, maxH: number): Block {
  const w = Math.min(whole(item.w, 1), maxW);
  const h = Math.min(whole(item.h, 1), maxH);
  return {
    id: item.id,
    w,
    h,
    cut: cleanCuts(item.cut, w, h),
    slot: item.slot,
    area: item.area,
    x: 0,
    y: 0,
    set: false,
    host: undefined,
    guests: [],
  };
}

function settle(blocks: Block[]): Block[] {
  const { seatings, free } = seatGuests(blocks);
  for (const { guest, host, corner } of seatings) {
    guest.host = host.id;
    guest.cut = {};
    host.guests.push({ block: guest, corner });
  }
  return free;
}

function arrange(blocks: Block[], cols: number, height: number, options: PackOptions): Grid {
  const { layout = 'dense' } = options;
  if (layout === 'areas') return placeAreas(blocks, cols, options.areas);
  const free = settle(blocks);
  if (layout === 'rail') return rail(blocks, free, height);
  if (layout === 'columns') return columns(free, cols);
  if (layout === 'rows') return rows(free, cols);
  return firstFit(free, cols, layout === 'flow');
}

function toPlaced(block: Block): Placed {
  const { id, x, y, w, h, cut, host } = block;
  return host === undefined ? { id, x, y, w, h, cut } : { id, x, y, w, h, cut, host };
}

export function pack(items: readonly Item[], cols: number, options: PackOptions = {}): Board {
  const width = whole(cols, 1);
  const height = whole(options.rows ?? 4, 1);
  const isRail = options.layout === 'rail';
  const blocks = items.map((item) => createBlock(item, isRail ? Infinity : width, isRail ? height : Infinity));
  const grid = arrange(blocks, width, height, options);
  if (options.fill && !isRail) grow(grid, blocks);
  return {
    cols: grid.cols,
    rows: grid.rows,
    items: blocks.filter((block) => block.set).map(toPlaced),
    missing: blocks.filter((block) => !block.set).map((block) => block.id),
    at: (x, y) => grid.at(x, y),
  };
}

type Layout = (items: readonly Item[], cols: number, options?: Omit<PackOptions, 'layout'>) => Board;

const named =
  (layout: LayoutName): Layout =>
  (items, cols, options = {}) =>
    pack(items, cols, { ...options, layout });

export const layouts: Readonly<Record<LayoutName, Layout>> = {
  dense: named('dense'),
  flow: named('flow'),
  columns: named('columns'),
  rows: named('rows'),
  areas: named('areas'),
  rail: named('rail'),
};
