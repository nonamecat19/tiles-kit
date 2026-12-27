import { isCount, isSize } from '../layout/size';
import { CORNERS } from '../layout/types';
import type { Corner, Cuts, Size, TileSize } from '../layout/types';
import type { TileOptions, TileSpec } from '../plan/types';
import type { Tiles } from './contract';

export interface TileProblem {
  readonly id: string;
  readonly message: string;
}

type Told = (message: string) => void;

const COUNT = /^\s*([1-9]\d*)\s*$/;
const SIZE = '{ w, h } with whole numbers of at least 1';

export function show(value: unknown): string {
  if (typeof value === 'number') return String(value);
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

function count(data: DOMStringMap, key: string, name: string, told: Told | undefined): number | undefined {
  const text = data[key];
  if (text === undefined) return undefined;
  const n = COUNT.exec(text)?.[1];
  if (n === undefined) told?.(`has ${name}="${text}". Expected a whole number of at least 1.`);
  return n === undefined ? undefined : Number(n);
}

function markupSize(data: DOMStringMap, told: Told | undefined): Size | undefined {
  const w = count(data, 'w', 'data-w', told);
  const h = count(data, 'h', 'data-h', told);
  return w === undefined && h === undefined ? undefined : { w: w ?? 1, h: h ?? 1 };
}

function markupCut(data: DOMStringMap, told: Told | undefined): Cuts | undefined {
  const text = data['cut'];
  if (!text) return undefined;
  if (!CORNERS.includes(text as Corner)) {
    told?.(`has data-cut="${text}". Expected tl, tr, br or bl.`);
    return undefined;
  }
  const w = count(data, 'cutW', 'data-cut-w', told) ?? 1;
  const h = count(data, 'cutH', 'data-cut-h', told) ?? 1;
  return { [text]: { w, h } };
}

function givenSize(size: TileSize | undefined, name: string, told: Told | undefined): TileSize | undefined {
  if (size === undefined) return undefined;
  if (!isSize(size)) {
    told?.(`has ${name} ${show(size)}. Expected ${SIZE}.`);
    return undefined;
  }
  const { w, h, upTo } = size as TileSize;
  if (upTo === undefined) return { w, h };
  if (typeof upTo !== 'object' || upTo === null) {
    told?.(`has ${name}.upTo ${show(upTo)}. Expected { [columns]: { w, h } }.`);
    return { w, h };
  }
  const steps: Record<number, Size> = {};
  for (const [cols, step] of Object.entries(upTo)) {
    if (step === undefined) continue;
    if (!isCount(Number(cols)))
      told?.(
        `has ${name}.upTo with the key ${show(cols)}. Expected a number of columns, for example { 4: { w: 2, h: 1 } }.`,
      );
    else if (isSize(step)) steps[Number(cols)] = { w: step.w, h: step.h };
    else told?.(`has ${name}.upTo[${cols}] ${show(step)}. Expected ${SIZE}.`);
  }
  return { w, h, upTo: steps };
}

function givenCut(cut: Cuts | undefined, told: Told | undefined): Cuts | undefined {
  if (cut === undefined) return undefined;
  if (typeof cut !== 'object' || cut === null || Array.isArray(cut)) {
    told?.(`has cut ${show(cut)}. Expected tl, tr, br or bl with { w, h }.`);
    return undefined;
  }
  const good: { [C in Corner]?: Size } = {};
  for (const [corner, size] of Object.entries(cut)) {
    if (size === undefined) continue;
    if (CORNERS.includes(corner as Corner) && isSize(size)) good[corner as Corner] = { w: size.w, h: size.h };
    else told?.(`has cut.${corner} ${show(size)}. Expected tl, tr, br or bl with { w, h }.`);
  }
  return good;
}

function givenTile(tile: TileOptions | undefined, told: Told | undefined): TileOptions | undefined {
  if (tile === undefined || (typeof tile === 'object' && tile !== null && !Array.isArray(tile))) return tile;
  told?.(`has ${show(tile)} in the tiles option. Expected { size, sizePlain, cut }.`);
  return undefined;
}

export function readTile(
  data: DOMStringMap,
  tiles: Tiles | undefined,
  report?: (problem: TileProblem) => void,
): TileSpec {
  const id = data['tile']!;
  const told: Told | undefined = report && ((text) => report({ id, message: `tiles-kit: tile "${id}" ${text}` }));
  const given = givenTile(tiles && Object.hasOwn(tiles, id) ? tiles[id] : undefined, told);
  return {
    id,
    size: givenSize(given?.size, 'size', told) ?? markupSize(data, told),
    sizePlain: givenSize(given?.sizePlain, 'sizePlain', told),
    cut: givenCut(given?.cut, told) ?? markupCut(data, told),
    slot: data['slot'],
    area: data['area'],
  };
}
