import type { ThemeLayer } from './types';

export const themeDefaults: ThemeLayer = {
  wall: {
    gap: 12,
    r: 24,
    corner: 'round',
    joint: 'equal',
    nest: 'cut',
    inset: 12,
    seat: 'concentric',
    stiff: 180,
    damp: 0.82,
    stretch: 0.6,
    stagger: 0,
    travel: 'glide',
    quant: 0,
    tilt: 0,
    ring: 1.5,
    aspect: 1,
  },
  page: { hue: 0, shadow: [] },
  type: {
    font: ['Inter Tight', 'Segoe UI', 'sans-serif'],
    size: 17,
    weight: 500,
    num: { font: ['Inter Tight', 'sans-serif'], weight: 500, space: -0.06, scale: 1 },
  },
  common: {
    pad: 22,
    numInk: 'currentColor',
    status: {
      done: '#45B077',
      onDone: '#10201A',
      warning: '#F2B632',
      onWarning: '#1F1600',
      error: '#AE241B',
      onError: '#FFFFFF',
    },
    press: { tile: 0, content: 0, seconds: 0 },
    controls: {
      track: { fill: { ink: 0.16 }, height: 52 },
      thumb: { w: 6, h: 26, r: 3, x: -12, y: 0, shadow: [] },
      check: { shown: false, fill: [], on: 'currentColor', r: 0, line: 0, shadow: [] },
      wave: { r: 3 },
      bar: { fill: { ink: 0.28 }, r: 14, shadow: [] },
    },
  },
};
