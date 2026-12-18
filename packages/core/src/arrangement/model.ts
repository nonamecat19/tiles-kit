import type { Sizes } from '../layout/types';

export const MAX_ROWS = 8;
export const MAX_COLS = 100;

export interface Model {
  order: string[] | null;
  sizes: Sizes;
  opened: string | null;
  editing: boolean;
  selected: string | null;
}

export const createModel = (): Model => ({ order: null, sizes: {}, opened: null, editing: false, selected: null });

export function syncOrder(model: Model, ids: readonly string[]): string[] {
  if (!model.order) return [...ids];
  const known = new Set(ids);
  const kept = model.order.filter((id) => known.has(id));
  const placed = new Set(kept);
  return [...kept, ...ids.filter((id) => !placed.has(id))];
}

export function adopt(model: Model, before: readonly string[], now: readonly string[]): Model {
  const { opened } = model;
  const isGone = opened !== null && before.includes(opened) && !now.includes(opened);
  return adoptOrder(isGone ? openTile(model, null) : model, before, now);
}

function adoptOrder(model: Model, before: readonly string[], now: readonly string[]): Model {
  if (!model.order || (before.length === now.length && before.every((id, i) => id === now[i]))) return model;
  const survivors = now.filter((id) => before.includes(id));
  let next = 0;
  const order = syncOrder(model, [...model.order, ...before]).filter((id) => now.includes(id) || !before.includes(id));
  const moved = before.filter((id) => now.includes(id)).some((id, i) => id !== survivors[i]);
  const placed = moved ? order.map((id) => (survivors.includes(id) ? survivors[next++]! : id)) : order;
  now.forEach((id, i) => {
    if (!placed.includes(id)) placed.splice(i ? placed.indexOf(now[i - 1]!) + 1 : 0, 0, id);
  });
  return { ...model, order: placed };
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
  sizes: {
    ...model.sizes,
    [id]: { w: Math.max(1, Math.min(cols, w)), h: Math.max(1, Math.min(MAX_ROWS, h)) },
  },
});

export const openTile = (model: Model, id: string | null): Model =>
  model.opened === id ? model : { ...model, opened: id };

export const select = (model: Model, id: string | null): Model => ({ ...model, selected: id });

export const setEditing = (model: Model, ids: readonly string[], on: boolean): Model => ({
  ...model,
  editing: on,
  selected: on ? (model.selected ?? syncOrder(model, ids)[0] ?? null) : null,
});
