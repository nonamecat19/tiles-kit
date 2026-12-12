import type { CornerStyle, Joint, LayoutName, Seat } from './types';

export type Nest = 'cut' | 'inset' | 'plain';
export type Travel = 'glide' | 'lift' | 'fold';

export interface Settings {
  gap: number;
  r: number;
  corner: CornerStyle;
  joint: Joint;
  nest: Nest;
  inset: number;
  seat: Seat;
  layout: LayoutName;
  fill: boolean;
  aspect: number;
  cell: number;
  rows: number;
  stiff: number;
  damp: number;
  stretch: number;
  stagger: number;
  travel: Travel;
  quant: number;
  tilt: number;
  ring: number;
}

export type MotionSettings = Pick<
  Settings,
  'corner' | 'stiff' | 'damp' | 'stretch' | 'travel' | 'quant' | 'tilt' | 'ring'
>;

export const DEFAULTS: Readonly<Settings> = {
  gap: 12,
  r: 24,
  corner: 'round',
  joint: 'equal',
  nest: 'cut',
  inset: 12,
  seat: 'concentric',
  layout: 'dense',
  fill: false,
  aspect: 1,
  cell: 0,
  rows: 4,
  stiff: 180,
  damp: 0.82,
  stretch: 0.6,
  stagger: 0,
  travel: 'glide',
  quant: 0,
  tilt: 0,
  ring: 1.5,
};

export const BREAKS: Readonly<Record<number, number>> = { 0: 4, 560: 6, 740: 8, 1000: 12, 1500: 16 };

export const resolveSettings = (partial: Partial<Settings> = {}): Settings => ({ ...DEFAULTS, ...partial });

export function columnsFor(width: number, breaks: Readonly<Record<number, number>> = BREAKS): number {
  let from = 0;
  for (const key of Object.keys(breaks)) {
    const at = Number(key);
    if (at <= width && at > from) from = at;
  }
  return breaks[from] || 4;
}
