import { isSize } from '../layout/size';
import type { Size, Sizes } from '../layout/types';
import { MAX_COLS, MAX_ROWS, syncOrder } from './model';
import type { Model } from './model';

export interface Saved<Id extends string = string> {
  order: Id[];
  sizes: Sizes;
}

export interface SavedInput<Id extends string = string> {
  order?: readonly Id[] | undefined;
  sizes?: Sizes | undefined;
}

export const save = (model: Model, ids: readonly string[]): Saved => ({
  order: syncOrder(model, ids),
  sizes: Object.fromEntries(Object.entries(model.sizes).map(([id, { w, h }]) => [id, { w, h }])),
});

const readOrder = (order: unknown): string[] | null =>
  Array.isArray(order) ? [...new Set(order.filter((id): id is string => typeof id === 'string'))] : null;

const readSizes = (sizes: unknown): Sizes =>
  Object.fromEntries(
    Object.entries(sizes ?? {})
      .filter((entry): entry is [string, Size] => isSize(entry[1]))
      .map(([id, { w, h }]) => [id, { w: Math.min(MAX_COLS, w), h: Math.min(MAX_ROWS, h) }]),
  );

export const load = (model: Model, saved: SavedInput | null | undefined): Model => ({
  ...model,
  order: readOrder(saved?.order),
  sizes: readSizes(saved?.sizes),
});
