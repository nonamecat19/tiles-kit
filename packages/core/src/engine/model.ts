import type { Size } from '../types';
import type { Plan } from './plan';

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

export function adopt(model: Model, before: readonly string[], now: readonly string[]): Model {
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

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function pressKey(model: Model, plan: Plan, tile: string | null, key: string, shift = false): Model {
  if (key === 'Escape') return model.focused === null ? model : { ...model, focused: null };
  const arrow = ARROWS[key];
  if (!model.editing || !arrow || tile === null) return model;
  const targets = new Map(plan.targets.map((t) => [t.id, t]));
  const id = targets.get(tile)?.host ?? tile;
  const target = targets.get(id);
  if (!target) return model;
  const picked = select(model, id);
  if (shift) return resize(picked, id, target.span[0] + arrow[0], target.span[1] + arrow[1], plan.cols);
  const ids = plan.order;
  const leads = ids.filter((other) => (targets.get(other)?.host ?? null) === null);
  const next = leads[leads.indexOf(id) + arrow[0] + arrow[1]];
  return next === undefined ? picked : reorder(picked, ids, id, next);
}
