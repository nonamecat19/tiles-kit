import { cells, cleanCuts, isLeft, isTop } from './cuts';
import { Grid } from './grid';
import type { Block } from './grid';
import { CORNERS } from './types';
import type { AreaGrid, Areas, Corner, Size } from './types';

const EXAMPLE = '{ 4: [["clock", "clock", "mail", null]] }';

export class LayoutError extends Error {
  readonly tiles: readonly string[];

  constructor(message: string, tiles: readonly string[] = []) {
    super(message);
    this.tiles = tiles;
  }
}

function gridFor(areas: Areas | undefined, cols: number): AreaGrid {
  const steps = Object.keys(areas ?? {})
    .map(Number)
    .sort((a, b) => a - b);
  const grid = areas?.[steps.filter((step) => step <= cols).at(-1) ?? steps[0] ?? NaN];
  const width = Array.isArray(grid) ? (grid[0]?.length ?? 0) : 0;
  if (!grid || !width) throw new LayoutError(`tiles-kit: layout "areas" needs a grid, for example ${EXAMPLE}`);
  grid.forEach((row, y) => {
    if (!Array.isArray(row))
      throw new LayoutError(`tiles-kit: areas row ${y + 1} must be an array of names, for example ${EXAMPLE}`);
    if (row.length !== width)
      throw new LayoutError(`tiles-kit: areas row ${y + 1} has ${row.length} cells, expected ${width}`);
  });
  return grid;
}

const areaOf = (tile: { readonly id: string; readonly area?: string | undefined }): string => tile.area || tile.id;

function findCells(plan: AreaGrid): Map<string, [number, number][]> {
  const found = new Map<string, [number, number][]>();
  plan.forEach((row, y) =>
    row.forEach((name, x) => {
      if (!name) return;
      const same = found.get(name);
      if (same) same.push([x, y]);
      else found.set(name, [[x, y]]);
    }),
  );
  return found;
}

function shapeBlock(block: Block, area: string, plan: AreaGrid, found: [number, number][]): [number, number] {
  const xs = found.map((p) => p[0]);
  const ys = found.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  block.w = Math.max(...xs) - x0 + 1;
  block.h = Math.max(...ys) - y0 + 1;
  const has = (x: number, y: number) => plan[y0 + y]?.[x0 + x] === area;
  const cut: { [C in Corner]?: Size } = {};
  for (const corner of CORNERS) {
    const X = (i: number) => (isLeft(corner) ? i : block.w - 1 - i);
    const Y = (i: number) => (isTop(corner) ? i : block.h - 1 - i);
    let w = 0;
    let h = 0;
    while (w < block.w && !has(X(w), Y(0))) w++;
    while (h < block.h && !has(X(0), Y(h))) h++;
    if (w && h) cut[corner] = { w, h };
  }
  block.cut = cleanCuts(cut, block.w, block.h);
  const shape = cells(block);
  if (shape.length !== found.length || !shape.every(([x, y]) => has(x, y)))
    throw new LayoutError(
      `tiles-kit: area "${area}" must be a rectangle, optionally with rectangular corners cut out`,
      [block.id],
    );
  return [x0, y0];
}

export function placeAreas(blocks: Block[], cols: number, areas: Areas | undefined): Grid {
  const plan = gridFor(areas, cols);
  const found = findCells(plan);
  const grid = new Grid(plan[0]!.length);
  const owners = new Map<string, string>();
  for (const block of blocks) {
    const area = areaOf(block);
    const own = found.get(area);
    if (!own) continue;
    const owner = owners.get(area);
    if (owner !== undefined)
      throw new LayoutError(`tiles-kit: tiles "${owner}" and "${block.id}" both claim the area "${area}"`, [
        owner,
        block.id,
      ]);
    owners.set(area, block.id);
    const [x, y] = shapeBlock(block, area, plan, own);
    grid.put(block, x, y);
  }
  grid.rows = plan.length;
  return grid;
}
