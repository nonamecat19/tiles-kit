import { createModel, plan, resolveSettings } from '../src/index';
import type { Model, PlanInput, Settings, TileSpec } from '../src/index';

export const DEMO: TileSpec[] = [
  { id: 'clock', size: '6x3 4:4x3', sizePlain: '6x3 8:5x3 6:4x3 4:4x3', cut: 'br:2x1' },
  { id: 'date', size: '2x1', sizePlain: '3x1 8:3x1 6:2x1 4:4x1', slot: 'clock' },
  { id: 'mail', size: '2x3', sizePlain: '2x3 8:2x2 6:2x2 4:3x2', cut: 'br:1x1' },
  { id: 'new', size: '1x1', sizePlain: '1x2', slot: 'mail' },
  { id: 'sky', size: '4x3 6:4x2', sizePlain: '4x2' },
  { id: 'music', size: '5x2 8:4x2', sizePlain: '5x2 8:3x2 6:6x2 4:3x2', cut: 'br:1x1' },
  { id: 'play', size: '1x1', sizePlain: '1x2', slot: 'music' },
  { id: 'cpu', size: '3x2 8:2x2', sizePlain: '2x2 8:3x3 6:2x3 4:4x2' },
  { id: 'tasks', size: '4x3', sizePlain: '3x3 8:4x3 6:3x3 4:3x3', cut: 'br:1x1' },
  { id: 'add', size: '1x1', sizePlain: '1x1 8:1x3 6:1x3 4:1x3', slot: 'tasks' },
  { id: 'theme', size: '3x2 4:4x2', sizePlain: '4x2 8:3x2 6:3x2 4:4x2' },
  { id: 'build', size: '5x3 8:4x3', sizePlain: '5x3 8:5x3 6:6x3 4:4x3' },
  { id: 'vol', size: '4x2', sizePlain: '3x2 8:8x2 6:3x2 4:4x2' },
  { id: 'edit', size: '3x1 4:4x1', sizePlain: '4x1 8:3x1 6:6x1 4:4x1' },
];

export const planOf = (
  width: number,
  settings: Partial<Settings> = {},
  model: Partial<Model> = {},
  specs: TileSpec[] = DEMO,
  extra: Partial<PlanInput> = {},
) => plan({ specs, width, settings: resolveSettings(settings), model: { ...createModel(), ...model }, ...extra });
