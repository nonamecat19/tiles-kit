import type { DragAction } from '../motion/state';
import type { Plan } from '../plan/types';
import { openTile, reorder, resize, select } from './model';
import type { Model } from './model';

const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function pressKey(model: Model, plan: Plan, tile: string | null, key: string, shift = false): Model {
  if (key === 'Escape') return openTile(model, null);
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

export const applyDrag = (model: Model, plan: Plan, action: DragAction): Model =>
  action.type === 'resize'
    ? resize(model, action.id, action.w, action.h, plan.cols)
    : reorder(model, plan.order, action.id, action.to);
