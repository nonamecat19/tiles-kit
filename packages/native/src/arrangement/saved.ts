import { isSize } from '../layout/size';
import type { Size, Sizes } from '../layout/types';
import { MAX_COLS, MAX_ROWS, syncOrder } from './model';
import type { Model } from './model';

export interface Saved {
  order: string[];
  sizes: Sizes;
}

export interface SavedInput {
  order?: readonly string[] | undefined;
  sizes?: Sizes | undefined;
}

export const save = (model: Model, ids: readonly string[]): Saved => ({
  order: syncOrder(model, ids),
  sizes: Object.fromEntries(Object.entries(model.sizes).map(([id, { w, h }]) => [id, { w, h }])),
});

function cleanOrder(order: unknown): string[] | null {
  if (!Array.isArray(order)) return null;
  return [...new Set(order.filter((id): id is string => typeof id === 'string'))];
}

function cleanSizes(sizes: unknown): Sizes {
  if (typeof sizes !== 'object' || sizes === null) return {};
  const good = Object.entries(sizes).filter((entry): entry is [string, Size] => isSize(entry[1]));
  return Object.fromEntries(good.map(([id, { w, h }]) => [id, { w: Math.min(MAX_COLS, w), h: Math.min(MAX_ROWS, h) }]));
}

export const load = (model: Model, saved: SavedInput | null | undefined): Model => ({
  ...model,
  order: cleanOrder(saved?.order),
  sizes: cleanSizes(saved?.sizes),
});
