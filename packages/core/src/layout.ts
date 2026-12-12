import { CORNERS } from './types';
import type { Board, Corner, Cuts, Item, LayoutName, PackOptions, Placed, Size } from './types';

interface Tile {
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
  guests: { tile: Tile; corner: Corner }[];
}

type Shape = { w: number; h: number; cut?: Cuts | undefined };

const isLeft = (c: Corner) => c[1] === 'l';
const isTop = (c: Corner) => c[0] === 't';
const cutList = (cut: Cuts | undefined) => Object.entries(cut ?? {}) as [Corner, Size][];

export function cells(shape: Shape): [x: number, y: number][] {
  const cuts = cutList(shape.cut);
  const out: [number, number][] = [];
  for (let y = 0; y < shape.h; y++) {
    for (let x = 0; x < shape.w; x++) {
      const removed = cuts.some(
        ([c, [w, h]]) => (isLeft(c) ? x < w : x >= shape.w - w) && (isTop(c) ? y < h : y >= shape.h - h),
      );
      if (!removed) out.push([x, y]);
    }
  }
  return out;
}

function clash(a: Corner, [aw, ah]: Size, b: Corner, [bw, bh]: Size, w: number, h: number): boolean {
  const across = aw + bw >= w;
  const down = ah + bh >= h;
  if (isTop(a) === isTop(b)) return across;
  if (isLeft(a) === isLeft(b)) return down;
  return across && down;
}

function cleanCuts(cut: Cuts | undefined, w: number, h: number): Cuts {
  const out: Cuts = {};
  for (const [corner, size] of cutList(cut)) {
    const next: Size = [Math.min(whole(size[0], 0), w - 1), Math.min(whole(size[1], 0), h - 1)];
    if (next[0] < 1 || next[1] < 1) continue;
    if (cutList(out).some(([other, taken]) => clash(corner, next, other, taken, w, h))) continue;
    out[corner] = next;
  }
  return out;
}

function whole(n: number | undefined, min: number): number {
  return n !== undefined && Number.isFinite(n) ? Math.max(min, Math.floor(n)) : min;
}

class Grid {
  rows = 0;
  private readonly taken = new Map<number, string>();
  constructor(readonly cols: number) {}

  at(x: number, y: number): string | undefined {
    return x < 0 || y < 0 || x >= this.cols ? undefined : this.taken.get(y * this.cols + x);
  }

  fits(shape: readonly (readonly [x: number, y: number])[], w: number, x: number, y: number): boolean {
    if (x < 0 || x + w > this.cols) return false;
    for (const [cx, cy] of shape) if (this.at(x + cx, y + cy) !== undefined) return false;
    return true;
  }

  put(t: Tile, x: number, y: number): void {
    t.x = x;
    t.y = y;
    t.set = true;
    for (const [cx, cy] of cells(t)) this.taken.set((y + cy) * this.cols + x + cx, t.id);
    this.rows = Math.max(this.rows, y + t.h);
  }

  seat(t: Tile, x: number, y: number): void {
    this.put(t, x, y);
    for (const { tile, corner } of t.guests) {
      const [w, h] = t.cut[corner]!;
      tile.w = w;
      tile.h = h;
      this.put(tile, x + (isLeft(corner) ? 0 : t.w - w), y + (isTop(corner) ? 0 : t.h - h));
    }
  }
}

function settle(tiles: Tile[]): Tile[] {
  const ids = new Map(tiles.map((t) => [t.id, t]));
  const wants = (t: Tile) => {
    const host = t.slot === undefined || t.slot === t.id ? undefined : ids.get(t.slot);
    return !!host && cutList(host.cut).length > 0;
  };
  const queue = [...tiles.filter((t) => !wants(t)), ...tiles.filter(wants)];
  const done = new Set<Tile>();
  const free: Tile[] = [];
  for (const t of queue) {
    if (t.host !== undefined) continue;
    done.add(t);
    free.push(t);
    const corners = cutList(t.cut);
    for (const guest of tiles) {
      if (guest.slot !== t.id || guest.host !== undefined || done.has(guest)) continue;
      const spot = corners[t.guests.length];
      if (!spot) break;
      guest.host = t.id;
      guest.cut = {};
      t.guests.push({ tile: guest, corner: spot[0] });
    }
  }
  return free;
}

function firstFit(free: Tile[], cols: number, keepOrder: boolean): Grid {
  const grid = new Grid(cols);
  let fromX = 0;
  let fromY = 0;
  for (const t of free) {
    let x = keepOrder ? fromX : 0;
    let y = keepOrder ? fromY : 0;
    const shape = cells(t.guests.length ? { w: t.w, h: t.h } : t);
    while (!grid.fits(shape, t.w, x, y)) {
      x++;
      if (x + t.w > cols) {
        x = 0;
        y++;
      }
    }
    grid.seat(t, x, y);
    fromX = x + t.w;
    fromY = y;
  }
  return grid;
}

function columns(free: Tile[], cols: number): Grid {
  const grid = new Grid(cols);
  const sky = new Array<number>(cols).fill(0);
  for (const t of free) {
    let bestX = 0;
    let bestY = Infinity;
    for (let x = 0; x + t.w <= cols; x++) {
      const y = Math.max(...sky.slice(x, x + t.w));
      if (y < bestY) {
        bestY = y;
        bestX = x;
      }
    }
    grid.seat(t, bestX, bestY);
    sky.fill(bestY + t.h, bestX, bestX + t.w);
  }
  return grid;
}

function rows(free: Tile[], cols: number): Grid {
  const grid = new Grid(cols);
  let row: Tile[] = [];
  let used = 0;
  let y = 0;
  const flush = () => {
    if (!row.length) return;
    const h = Math.max(...row.map((t) => t.h));
    for (let i = 0; used < cols; i = (i + 1) % row.length, used++) row[i]!.w++;
    let x = 0;
    for (const t of row) {
      t.h = h;
      grid.seat(t, x, y);
      x += t.w;
    }
    y += h;
    row = [];
    used = 0;
  };
  for (const t of free) {
    if (used + t.w > cols) flush();
    row.push(t);
    used += t.w;
  }
  flush();
  return grid;
}

function areas(tiles: Tile[], cols: number, plans: PackOptions['areas']): Grid {
  const steps = Object.keys(plans ?? {})
    .map(Number)
    .sort((a, b) => a - b);
  const plan = plans?.[steps.filter((n) => n <= cols).at(-1) ?? steps[0] ?? NaN];
  const width = plan?.[0]?.length ?? 0;
  if (!plan || !width)
    throw new Error('tiles-kit: layout "areas" needs a non-empty plan, for example { 4: ["aab", "aac"] }');
  if (plan.some((row) => row.length !== width))
    throw new Error(`tiles-kit: every row of the plan "${plan.join('|')}" must have the same length`);

  const grid = new Grid(width);
  const owners = new Map<string, string>();
  for (const t of tiles) {
    if (!t.area) continue;
    const found: [number, number][] = [];
    plan.forEach((row, y) => [...row].forEach((name, x) => name === t.area && found.push([x, y])));
    if (!found.length) continue;
    const owner = owners.get(t.area);
    if (owner !== undefined)
      throw new Error(`tiles-kit: tiles "${owner}" and "${t.id}" both claim the area "${t.area}"`);
    owners.set(t.area, t.id);

    const xs = found.map((p) => p[0]);
    const ys = found.map((p) => p[1]);
    const x0 = Math.min(...xs);
    const y0 = Math.min(...ys);
    t.w = Math.max(...xs) - x0 + 1;
    t.h = Math.max(...ys) - y0 + 1;
    const has = (x: number, y: number) => plan[y0 + y]?.[x0 + x] === t.area;
    const cut: Cuts = {};
    for (const corner of CORNERS) {
      const X = (i: number) => (isLeft(corner) ? i : t.w - 1 - i);
      const Y = (i: number) => (isTop(corner) ? i : t.h - 1 - i);
      let w = 0;
      let h = 0;
      while (w < t.w && !has(X(w), Y(0))) w++;
      while (h < t.h && !has(X(0), Y(h))) h++;
      if (w && h) cut[corner] = [w, h];
    }
    t.cut = cleanCuts(cut, t.w, t.h);
    const shape = cells(t);
    if (shape.length !== found.length || !shape.every(([x, y]) => has(x, y))) {
      throw new Error(`tiles-kit: area "${t.area}" must be a rectangle, optionally with rectangular corners cut out`);
    }
    grid.put(t, x0, y0);
  }
  grid.rows = plan.length;
  return grid;
}

const MIRROR: Record<Corner, Corner> = { tl: 'tl', br: 'br', tr: 'bl', bl: 'tr' };

function flip(t: Tile): void {
  [t.w, t.h] = [t.h, t.w];
  [t.x, t.y] = [t.y, t.x];
  t.cut = Object.fromEntries(cutList(t.cut).map(([c, [w, h]]) => [MIRROR[c], [h, w]]));
  for (const g of t.guests) g.corner = MIRROR[g.corner];
}

function rail(tiles: Tile[], free: Tile[], height: number): Grid {
  tiles.forEach(flip);
  const turned = firstFit(free, height, false);
  tiles.forEach(flip);
  const grid = new Grid(Math.max(1, turned.rows));
  for (const t of tiles) grid.put(t, t.x, t.y);
  grid.rows = height;
  return grid;
}

function grow(grid: Grid, tiles: Tile[]): void {
  const open = (x: number, y: number) => x < grid.cols && y < grid.rows && grid.at(x, y) === undefined;
  const run = (n: number, test: (i: number) => boolean) => Array.from({ length: n }, (_, i) => i).every(test);
  for (const t of tiles) {
    if (!t.set || t.host !== undefined) continue;
    const { tr, br, bl } = t.cut;
    while (!tr && !br && run(t.h, (i) => open(t.x + t.w, t.y + i))) {
      t.w++;
      grid.put(t, t.x, t.y);
    }
    while (!bl && !br && run(t.w, (i) => open(t.x + i, t.y + t.h))) {
      t.h++;
      grid.put(t, t.x, t.y);
    }
  }
}

export function pack(items: readonly Item[], cols: number, options: PackOptions = {}): Board {
  const { layout = 'dense', fill = false } = options;
  const width = whole(cols, 1);
  const height = whole(options.rows ?? 4, 1);
  const isRail = layout === 'rail';

  const tiles = items.map((item): Tile => {
    const w = isRail ? whole(item.w, 1) : Math.min(whole(item.w, 1), width);
    const h = isRail ? Math.min(whole(item.h, 1), height) : whole(item.h, 1);
    const cut = cleanCuts(item.cut, w, h);
    return {
      id: item.id,
      w,
      h,
      cut,
      slot: item.slot,
      area: item.area,
      x: 0,
      y: 0,
      set: false,
      host: undefined,
      guests: [],
    };
  });

  let grid: Grid;
  if (layout === 'areas') {
    grid = areas(tiles, width, options.areas);
  } else {
    const free = settle(tiles);
    if (layout === 'rail') grid = rail(tiles, free, height);
    else if (layout === 'columns') grid = columns(free, width);
    else if (layout === 'rows') grid = rows(free, width);
    else grid = firstFit(free, width, layout === 'flow');
  }
  if (fill && !isRail) grow(grid, tiles);

  return {
    cols: grid.cols,
    rows: grid.rows,
    items: tiles
      .filter((t) => t.set)
      .map((t): Placed => {
        const placed: Placed = { id: t.id, x: t.x, y: t.y, w: t.w, h: t.h, cut: t.cut };
        if (t.host !== undefined) placed.host = t.host;
        return placed;
      }),
    missing: tiles.filter((t) => !t.set).map((t) => t.id),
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
