import { CORNERS } from '../types';
import type { Cuts, PackOptions } from '../types';
import { cells, cleanCuts, isLeft, isTop } from './cuts';
import { Grid } from './grid';
import type { Block } from './grid';

function choosePlan(plans: PackOptions['areas'], cols: number): readonly string[] {
  const steps = Object.keys(plans ?? {})
    .map(Number)
    .sort((a, b) => a - b);
  const plan = plans?.[steps.filter((n) => n <= cols).at(-1) ?? steps[0] ?? NaN];
  const width = plan?.[0]?.length ?? 0;
  if (!plan || !width)
    throw new Error('tiles-kit: layout "areas" needs a non-empty plan, for example { 4: ["aab", "aac"] }');
  if (plan.some((row) => row.length !== width))
    throw new Error(`tiles-kit: every row of the plan "${plan.join('|')}" must have the same length`);
  return plan;
}

function findCells(plan: readonly string[]): Map<string, [number, number][]> {
  const found = new Map<string, [number, number][]>();
  plan.forEach((row, y) =>
    [...row].forEach((name, x) => {
      const same = found.get(name);
      if (same) same.push([x, y]);
      else found.set(name, [[x, y]]);
    }),
  );
  return found;
}

function shapeBlock(block: Block, area: string, plan: readonly string[], found: [number, number][]): [number, number] {
  const xs = found.map((p) => p[0]);
  const ys = found.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  block.w = Math.max(...xs) - x0 + 1;
  block.h = Math.max(...ys) - y0 + 1;
  const has = (x: number, y: number) => plan[y0 + y]?.[x0 + x] === area;
  const cut: Cuts = {};
  for (const corner of CORNERS) {
    const X = (i: number) => (isLeft(corner) ? i : block.w - 1 - i);
    const Y = (i: number) => (isTop(corner) ? i : block.h - 1 - i);
    let w = 0;
    let h = 0;
    while (w < block.w && !has(X(w), Y(0))) w++;
    while (h < block.h && !has(X(0), Y(h))) h++;
    if (w && h) cut[corner] = [w, h];
  }
  block.cut = cleanCuts(cut, block.w, block.h);
  const shape = cells(block);
  if (shape.length !== found.length || !shape.every(([x, y]) => has(x, y)))
    throw new Error(`tiles-kit: area "${area}" must be a rectangle, optionally with rectangular corners cut out`);
  return [x0, y0];
}

export function placeAreas(blocks: Block[], cols: number, plans: PackOptions['areas']): Grid {
  const plan = choosePlan(plans, cols);
  const found = findCells(plan);
  const grid = new Grid(plan[0]!.length);
  const owners = new Map<string, string>();
  for (const block of blocks) {
    const own = block.area ? found.get(block.area) : undefined;
    if (!block.area || !own) continue;
    const owner = owners.get(block.area);
    if (owner !== undefined)
      throw new Error(`tiles-kit: tiles "${owner}" and "${block.id}" both claim the area "${block.area}"`);
    owners.set(block.area, block.id);
    const [x, y] = shapeBlock(block, block.area, plan, own);
    grid.put(block, x, y);
  }
  grid.rows = plan.length;
  return grid;
}
