import type { CornerStyle } from '@tiles-kit/core/pure';

export type Fill =
  { type: 'solid'; color: string } | { type: 'conic'; from: number; at: [number, number]; colors: string[] };

export interface Theme {
  gap: number;
  r: number;
  corner: CornerStyle;
  stiff: number;
  damp: number;
  stretch: number;
  stagger: number;
  ring: number;
  pad: number;
  ground: string;
  body: Record<string, Fill>;
  ink: Record<string, string>;
  rim: { radius: number; stop: number; colors: [string, string] } | null;
  shadow: { dx: number; dy: number; blur: number; color: string } | null;
}

const solid = (color: string): Fill => ({ type: 'solid', color });
const conic = (from: number, at: [number, number], ...colors: string[]): Fill => ({ type: 'conic', from, at, colors });

export const masonry: Theme = {
  gap: 12,
  r: 34,
  corner: 'squircle',
  stiff: 170,
  damp: 0.76,
  stretch: 0.9,
  stagger: 14,
  ring: 1.5,
  pad: 22,
  ground: '#D5DCD8',
  body: { a: solid('#10201A'), b: solid('#BDEB5E'), c: solid('#FBFCFA'), d: solid('#B9C6BF') },
  ink: { a: '#F1F6F2', b: '#15230A', c: '#10201A', d: '#10201A' },
  rim: null,
  shadow: null,
};

export const pearl: Theme = {
  gap: 14,
  r: 38,
  corner: 'squircle',
  stiff: 95,
  damp: 0.84,
  stretch: 0.8,
  stagger: 26,
  ring: 2,
  pad: 24,
  ground: '#E9E8EE',
  body: {
    a: conic(210, [0.78, 1.12], '#B9C8FF', '#D9B8FF', '#FFB9D6', '#FFD6B0', '#C4F3DA', '#AEE6FF', '#B9C8FF'),
    b: conic(30, [1.1, 0], '#FFD9B8', '#FFBFCB', '#E6C2FF', '#FFD9B8'),
    c: conic(120, [0, 1.1], '#FFFFFF', '#EEF6FF', '#F8EDFF', '#FFF5EC', '#EDFFF7', '#FFFFFF'),
    d: conic(300, [1, 1], '#BDF0E2', '#BFDFFF', '#D8CCFF', '#F9CDE9', '#BDF0E2'),
  },
  ink: { a: '#1D1B2B', b: '#1D1B2B', c: '#1D1B2B', d: '#1D1B2B' },
  rim: { radius: 320, stop: 0.7, colors: ['rgba(255,255,255,1)', 'rgba(255,255,255,0.35)'] },
  shadow: { dx: 0, dy: 10, blur: 14, color: 'rgba(70,60,110,0.14)' },
};

export const themes: Record<string, Theme> = { masonry, pearl };
