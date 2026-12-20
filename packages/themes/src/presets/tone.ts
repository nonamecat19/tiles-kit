import type { Live, ThemeDefinition } from '../theme/types';

const hue: Live = { mx: 14, hue: 1 };
const accent: Live = { base: 150, mx: 14, hue: 1 };

export const tone: ThemeDefinition = {
  name: 'tone',
  label: 'Tone',
  wall: { nest: 'plain', gap: 3, r: 36, corner: 'round', joint: 'gap', stiff: 260, damp: 1, stretch: 0.2, stagger: 18 },
  page: {
    hue: 202.4,
    ground: { oklch: [0.985, 0.006, hue] },
    ink: { oklch: [0.24, 0.06, hue] },
    pick: 'var(--tk-ink0)',
  },
  type: {
    num: { font: ['Manrope', 'sans-serif'], weight: 500, space: -0.085, scale: 0.9 },
    font: ['Manrope', 'Segoe UI', 'sans-serif'],
    size: 16,
    weight: 500,
  },
  common: {
    pad: 24,
    hot: { oklch: [0.62, 0.19, accent] },
    onHot: { oklch: [0.18, 0.05, accent] },
    status: {
      done: '#49AF7E',
      onDone: '#08160F',
      warning: '#FACE62',
      onWarning: '#1F1600',
      error: '#AC2724',
      onError: '#FFFFFF',
    },
    controls: {
      track: { height: 14, r: 7, fill: { oklch: [0.8, 0.06, hue] }, rangeHeight: 44 },
      thumb: { w: 36, h: 36, r: 18, fill: 'var(--tk-ink0)', x: 0 },
      button: { r: 8 },
      bar: { r: 3 },
    },
  },
  tones: {
    a: {
      body: { oklch: [0.36, 0.1, hue] },
      ink: { oklch: [0.97, 0.02, hue] },
      onInk: { oklch: [0.36, 0.1, hue] },
    },
    b: {
      body: { oklch: [0.74, 0.135, hue] },
      ink: { oklch: [0.2, 0.06, hue] },
      onInk: { oklch: [0.95, 0.04, hue] },
    },
    c: {
      body: { oklch: [0.945, 0.03, hue] },
      ink: { oklch: [0.24, 0.06, hue] },
      muted: { oklch: [0.43, 0.06, hue] },
      bodyAlt: { oklch: [0.915, 0.045, hue] },
    },
    d: {
      body: { oklch: [0.86, 0.07, hue] },
      ink: { oklch: [0.24, 0.07, hue] },
      muted: { oklch: [0.36, 0.07, hue] },
    },
  },
  guestTones: { a: { body: { oklch: [0.46, 0.115, hue] } } },
  dark: {
    page: { ground: { oklch: [0.13, 0.02, hue] }, ink: { oklch: [0.96, 0.02, hue] } },
    common: {
      status: {
        done: '#58C38F',
        onDone: '#08160F',
        warning: '#FCD679',
        onWarning: '#1F1600',
        error: '#DE4E49',
        onError: '#160202',
      },
      controls: { track: { fill: { oklch: [0.4, 0.06, hue] } } },
      hot: { oklch: [0.72, 0.16, accent] },
    },
    tones: {
      a: {
        body: { oklch: [0.9, 0.06, hue] },
        ink: { oklch: [0.22, 0.06, hue] },
        onInk: { oklch: [0.95, 0.03, hue] },
      },
      b: {
        body: { oklch: [0.68, 0.135, hue] },
        ink: { oklch: [0.16, 0.05, hue] },
        onInk: { oklch: [0.9, 0.06, hue] },
      },
      c: {
        body: { oklch: [0.25, 0.05, hue] },
        ink: { oklch: [0.96, 0.02, hue] },
        muted: { oklch: [0.8, 0.05, hue] },
        bodyAlt: { oklch: [0.29, 0.06, hue] },
      },
      d: {
        body: { oklch: [0.36, 0.08, hue] },
        ink: { oklch: [0.96, 0.02, hue] },
        muted: { oklch: [0.86, 0.05, hue] },
      },
    },
    guestTones: { a: { body: { oklch: [0.82, 0.09, hue] } } },
  },
};
