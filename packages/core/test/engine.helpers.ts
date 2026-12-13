import { createModel, plan, resolveSettings } from '../src/engine';
import type { Model, PlanInput, Settings, TileOptions, TileSpec } from '../src/engine';
import tiles from './saved/demo-tiles.json';

const SLOTS: Record<string, string> = { date: 'clock', new: 'mail', play: 'music', add: 'tasks' };

export const DEMO: TileSpec[] = Object.entries(tiles as Record<string, TileOptions>).map(([id, tile]) => ({
  id,
  ...tile,
  slot: SLOTS[id],
}));

export const planOf = (
  width: number,
  settings: Partial<Settings> = {},
  model: Partial<Model> = {},
  specs: TileSpec[] = DEMO,
  extra: Partial<PlanInput> = {},
) => plan({ specs, width, settings: resolveSettings(settings), model: { ...createModel(), ...model }, ...extra });
