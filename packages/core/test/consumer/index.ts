import '@tiles-kit/core/css';
import { wall } from '@tiles-kit/core';
import type { TileOptions, WallInfo } from '@tiles-kit/core';
import { createModel, load, plan, resolveSettings } from '@tiles-kit/core/engine';
import type { Plan } from '@tiles-kit/core/engine';

export const stage = wall('[data-wall]', { gap: 8, layout: 'rows', tiles: { clock: { size: { w: 2, h: 1 } } } });
export const info: WallInfo | null = stage.info();
export const made: Plan = plan({
  specs: [{ id: 'a' }],
  width: 800,
  settings: resolveSettings({ gap: 8 }),
  model: load(createModel(), null),
});
stage.element.addEventListener('tk-order', ({ detail }) => detail.order.join());

// @ts-expect-error
wall('[data-wall]', { gpa: 1 });
// @ts-expect-error
wall('[data-wall]', { corner: 'bevl' });
// @ts-expect-error
stage.open(5);
// @ts-expect-error
export const size: TileOptions = { size: '3x2' };
// @ts-expect-error
resolveSettings({ gap: '8' });
// @ts-expect-error
stage.element.addEventListener('tk-order', ({ detail }) => detail.items);
