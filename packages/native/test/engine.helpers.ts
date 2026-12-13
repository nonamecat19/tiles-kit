import { createModel, plan, resolveSettings } from '../src/index';
import type { Model, PlanInput, Settings, TileSpec } from '../src/index';

export const DEMO: TileSpec[] = [
  {
    id: 'clock',
    size: { w: 6, h: 3, upTo: { 4: { w: 4, h: 3 } } },
    sizePlain: { w: 6, h: 3, upTo: { 4: { w: 4, h: 3 }, 6: { w: 4, h: 3 }, 8: { w: 5, h: 3 } } },
    cut: { br: { w: 2, h: 1 } },
  },
  {
    id: 'date',
    size: { w: 2, h: 1 },
    sizePlain: { w: 3, h: 1, upTo: { 4: { w: 4, h: 1 }, 6: { w: 2, h: 1 }, 8: { w: 3, h: 1 } } },
    slot: 'clock',
  },
  {
    id: 'mail',
    size: { w: 2, h: 3 },
    sizePlain: { w: 2, h: 3, upTo: { 4: { w: 3, h: 2 }, 6: { w: 2, h: 2 }, 8: { w: 2, h: 2 } } },
    cut: { br: { w: 1, h: 1 } },
  },
  { id: 'new', size: { w: 1, h: 1 }, sizePlain: { w: 1, h: 2 }, slot: 'mail' },
  { id: 'sky', size: { w: 4, h: 3, upTo: { 6: { w: 4, h: 2 } } }, sizePlain: { w: 4, h: 2 } },
  {
    id: 'music',
    size: { w: 5, h: 2, upTo: { 8: { w: 4, h: 2 } } },
    sizePlain: { w: 5, h: 2, upTo: { 4: { w: 3, h: 2 }, 6: { w: 6, h: 2 }, 8: { w: 3, h: 2 } } },
    cut: { br: { w: 1, h: 1 } },
  },
  { id: 'play', size: { w: 1, h: 1 }, sizePlain: { w: 1, h: 2 }, slot: 'music' },
  {
    id: 'cpu',
    size: { w: 3, h: 2, upTo: { 8: { w: 2, h: 2 } } },
    sizePlain: { w: 2, h: 2, upTo: { 4: { w: 4, h: 2 }, 6: { w: 2, h: 3 }, 8: { w: 3, h: 3 } } },
  },
  {
    id: 'tasks',
    size: { w: 4, h: 3 },
    sizePlain: { w: 3, h: 3, upTo: { 4: { w: 3, h: 3 }, 6: { w: 3, h: 3 }, 8: { w: 4, h: 3 } } },
    cut: { br: { w: 1, h: 1 } },
  },
  {
    id: 'add',
    size: { w: 1, h: 1 },
    sizePlain: { w: 1, h: 1, upTo: { 4: { w: 1, h: 3 }, 6: { w: 1, h: 3 }, 8: { w: 1, h: 3 } } },
    slot: 'tasks',
  },
  {
    id: 'theme',
    size: { w: 3, h: 2, upTo: { 4: { w: 4, h: 2 } } },
    sizePlain: { w: 4, h: 2, upTo: { 4: { w: 4, h: 2 }, 6: { w: 3, h: 2 }, 8: { w: 3, h: 2 } } },
  },
  {
    id: 'build',
    size: { w: 5, h: 3, upTo: { 8: { w: 4, h: 3 } } },
    sizePlain: { w: 5, h: 3, upTo: { 4: { w: 4, h: 3 }, 6: { w: 6, h: 3 }, 8: { w: 5, h: 3 } } },
  },
  {
    id: 'vol',
    size: { w: 4, h: 2 },
    sizePlain: { w: 3, h: 2, upTo: { 4: { w: 4, h: 2 }, 6: { w: 3, h: 2 }, 8: { w: 8, h: 2 } } },
  },
  {
    id: 'edit',
    size: { w: 3, h: 1, upTo: { 4: { w: 4, h: 1 } } },
    sizePlain: { w: 4, h: 1, upTo: { 4: { w: 4, h: 1 }, 6: { w: 6, h: 1 }, 8: { w: 3, h: 1 } } },
  },
];

export const planOf = (
  width: number,
  settings: Partial<Settings> = {},
  model: Partial<Model> = {},
  specs: TileSpec[] = DEMO,
  extra: Partial<PlanInput> = {},
) => plan({ specs, width, settings: resolveSettings(settings), model: { ...createModel(), ...model }, ...extra });
