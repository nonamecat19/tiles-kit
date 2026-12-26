import type { TileSpec } from '../../src/index';

export const WIDTH = 380;

export const BOARD: TileSpec[] = [
  { id: 'clock', size: { w: 3, h: 2 }, cut: { br: { w: 1, h: 1 } } },
  { id: 'alarm', slot: 'clock' },
  { id: 'mail', size: { w: 1, h: 2 } },
  { id: 'map', size: { w: 2, h: 1, upTo: { 4: { w: 2, h: 2 } } } },
  { id: 'notes', size: { w: 2, h: 1 } },
  { id: 'music', size: { w: 1, h: 1 } },
];

export const MANY: TileSpec[] = Array.from({ length: 30 }, (_, i) => ({
  id: `t${i}`,
  size: { w: 1 + (i % 2), h: 1 + (i % 3 === 0 ? 1 : 0) },
  ...(i % 6 === 3 ? { size: { w: 2, h: 2 }, cut: { br: { w: 1, h: 1 } } } : {}),
}));
