import type { Size } from './types';
import type { Plan } from './plan/index';

export interface Model {
  order: string[] | null;
  sizes: Record<string, Size>;
  focused: string | null;
  editing: boolean;
  selected: string | null;
}

export interface Saved {
  order: string[];
  sizes: Record<string, Size>;
}

export const MAX_ROWS = 8;

export const createModel = (): Model => ({ order: null, sizes: {}, focused: null, editing: false, selected: null });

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
  if (!model.order || isSameList(before, now)) return model;
  const was = new Set(before);
  const is = new Set(now);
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
  sizes: { ...model.sizes, [id]: [Math.max(1, Math.min(cols, w)), Math.max(1, Math.min(MAX_ROWS, h))] },
});

export const toggleFocus = (model: Model, id: string | null): Model => ({
  ...model,
  focused: model.focused === id ? null : id,
});

export const select = (model: Model, id: string | null): Model => ({ ...model, selected: id });

export const setEditing = (model: Model, ids: readonly string[], on: boolean): Model => ({
  ...model,
  editing: on,
  selected: on ? (model.selected ?? syncOrder(model, ids)[0] ?? null) : null,
});

export const save = (model: Model, ids: readonly string[]): Saved => ({
  order: syncOrder(model, ids),
  sizes: Object.fromEntries(Object.entries(model.sizes).map(([id, [w, h]]) => [id, [w, h] as const])),
});

export const load = (model: Model, saved: Partial<Saved> | null | undefined): Model => ({
  ...model,
  order: saved?.order ? [...saved.order] : null,
  sizes: { ...(saved?.sizes ?? {}) },
});

export function nudge(model: Model, plan: Plan, tile: string, dx: number, dy: number, grow = false): Model {
  if (!model.editing) return model;
  const id = plan.targets.find((t) => t.id === tile)?.host ?? tile;
  const target = plan.targets.find((t) => t.id === id);
  if (!target) return model;
  const picked = select(model, id);
  if (grow) return resize(picked, id, target.span[0] + dx, target.span[1] + dy, plan.cols);
  const guests = new Set(plan.targets.filter((t) => t.host !== null).map((t) => t.id));
  const leads = plan.order.filter((other) => !guests.has(other));
  const next = leads[leads.indexOf(id) + dx + dy];
  return next === undefined ? picked : reorder(picked, plan.order, id, next);
}
