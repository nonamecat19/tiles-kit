import type { ResolvedLayer } from '@tiles-kit/themes';
import { flat } from '../surface/paint';
import type { Layers } from '../theme/skin';

export type Material = 'glass' | 'frost' | 'smoke' | 'line' | 'window';

export interface MaterialLook {
  body: Layers;
  rim: Layers | null;
  behind: string | null;
}

const glow: ResolvedLayer = {
  paint: {
    type: 'radial',
    shape: 'circle',
    size: [260, 260],
    at: [
      { base: 0, pct: 30 },
      { base: 0, pct: 0 },
    ],
    stops: [
      { color: '#fffffff2', at: 0 },
      { color: '#ffffff38', at: { base: 0, pct: 70 } },
    ],
    repeat: false,
  },
};

export const materialLook = (material: Material, ink: string): MaterialLook => {
  switch (material) {
    case 'glass':
      return {
        body: flat('rgba(255, 255, 255, 0.12)'),
        rim: [glow],
        behind: 'blur(14px) saturate(1.7) brightness(1.08)',
      };
    case 'frost':
      return {
        body: flat('rgba(255, 255, 255, 0.58)'),
        rim: flat('rgba(255, 255, 255, 0.7)'),
        behind: 'blur(33.6px) saturate(1.3)',
      };
    case 'smoke':
      return {
        body: flat('rgba(8, 12, 18, 0.62)'),
        rim: flat('rgba(255, 255, 255, 0.16)'),
        behind: 'blur(22.4px) saturate(1.4)',
      };
    case 'line':
      return { body: [], rim: flat(ink), behind: null };
    case 'window':
      return { body: [], rim: null, behind: null };
  }
};
