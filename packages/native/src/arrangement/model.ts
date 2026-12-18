import type { Sizes } from '../layout/types';

export interface Model {
  order: string[] | null;
  sizes: Sizes;
  opened: string | null;
  editing: boolean;
  selected: string | null;
}

export const MAX_ROWS = 8;
export const MAX_COLS = 100;

export const createModel = (): Model => ({ order: null, sizes: {}, opened: null, editing: false, selected: null });

export function syncOrder(model: Model, ids: readonly string[]): string[] {
  if (!model.order) return [...ids];
  const known = new Set(ids);
  const kept = model.order.filter((id) => known.has(id));
  const placed = new Set(kept);
  return [...kept, ...ids.filter((id) => !placed.has(id))];
}

const isSameList = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id, i) => id === b[i]);

export function adopt(model: Model, before: readonly string[], now: readonly string[]): Model {
  if (isSameList(before, now)) return model;
  const was = new Set(before);
  const is = new Set(now);
  const { opened } = model;
  const left = opened !== null && was.has(opened) && !is.has(opened);
  const kept = left ? { ...model, opened: null } : model;
  if (!model.order) return kept;
  const survivors = now.filter((id) => was.has(id));
  const surviving = new Set(survivors);
  const order = syncOrder(model, [...model.order, ...before]).filter((id) => is.has(id) || !was.has(id));
  const moved = !isSameList(
    before.filter((id) => is.has(id)),
    survivors,
  );
  let next = 0;
  const placed = moved ? order.map((id) => (surviving.has(id) ? survivors[next++]! : id)) : order;
  now.forEach((id, i) => {
    if (!placed.includes(id)) placed.splice(i ? placed.indexOf(now[i - 1]!) + 1 : 0, 0, id);
  });
  return { ...kept, order: placed };
}

export function reorder(model: Model, ids: readonly string[], id: string, to: string): Model {
  const order = syncOrder(model, ids);
  const from = order.indexOf(id);
  const at = order.indexOf(to);
  if (from < 0 || at < 0 || from === at) return model;
  order.splice(from, 1);
  order.splice(at, 0, id);
  return { ...model, order };
}

export const resize = (model: Model, id: string, w: number, h: number, cols: number): Model => ({
  ...model,
  sizes: { ...model.sizes, [id]: { w: Math.max(1, Math.min(cols, w)), h: Math.max(1, Math.min(MAX_ROWS, h)) } },
});

export const openTile = (model: Model, id: string | null): Model =>
  model.opened === id ? model : { ...model, opened: id };

export const select = (model: Model, id: string | null): Model => ({ ...model, selected: id });

export const setEditing = (model: Model, ids: readonly string[], on: boolean): Model => ({
  ...model,
  editing: on,
  selected: on ? (model.selected ?? syncOrder(model, ids)[0] ?? null) : null,
});
