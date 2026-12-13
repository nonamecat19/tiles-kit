import type { DragAction } from '../motion/state';
import type { Plan } from '../plan/types';
import { reorder, resize, select } from './model';
import type { Model } from './model';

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

export const applyDrag = (model: Model, plan: Plan, action: DragAction): Model =>
  action.type === 'reorder'
    ? reorder(model, plan.order, action.id, action.to)
    : resize(model, action.id, action.w, action.h, plan.cols);
