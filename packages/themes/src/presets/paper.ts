import type { PlacedLayer, ThemeDefinition } from '../theme/types';

const sheet = 'var(--tk-sheet)';
const carbon = 'var(--tk-carbon)';
const dots: PlacedLayer = {
  paint: {
    type: 'radial',
    shape: 'circle',
    stops: [
      [carbon, 0, 1],
      ['transparent', 1.5],
    ],
  },
  position: [0, 0],
  size: [5, 5],
};
const lightDots: PlacedLayer = {
  paint: {
    type: 'radial',
    shape: 'circle',
    stops: [
      [sheet, 0, 1],
      ['transparent', 1.5],
    ],
  },
  position: [0, 0],
  size: [5, 5],
};

export const paper: ThemeDefinition = {
  name: 'paper',
  label: 'E-paper',
  wall: {
    nest: 'plain',
    gap: 9,
    r: 14,
    corner: 'round',
    stiff: 620,
    damp: 1,
    stretch: 0,
    stagger: 16,
    travel: 'glide',
    quant: 12,
    ring: 1.5,
  },
  page: { ground: '#D3D4CF', ink: carbon, pick: carbon },
  type: {
    num: { font: ['Literata', 'serif'], weight: 400, space: -0.05 },
    font: ['Literata', 'Georgia', 'serif'],
    size: 17,
    weight: 500,
  },
  common: {
    vars: { '--tk-sheet': '#E8E9E4', '--tk-carbon': '#151614' },
    ink: carbon,
    muted: carbon,
    onInk: sheet,
    hot: carbon,
    onHot: sheet,
    status: {
      done: '#72A288',
      onDone: '#151614',
      warning: '#E9CE90',
      onWarning: '#151614',
      error: '#873F36',
      onError: '#E8E9E4',
    },
    controls: {
      track: {
        height: 30,
        r: 6,
        fill: [dots, sheet],
      },
      thumb: { h: 18 },
      button: { r: 6 },
      bar: { r: 3 },
      wave: { r: 0 },
      check: { shown: true, line: 1.5, r: '50%', on: 'currentColor' },
    },
  },
  tones: {
    a: {
      body: carbon,
      ink: sheet,
      muted: sheet,
      onInk: carbon,
      controls: {
        bar: {
          fill: lightDots,
          shadow: [{ inset: true, spread: 1.5, color: sheet }],
          hot: sheet,
        },
      },
    },
    b: { body: '#B4B6AF', onInk: '#E8E9E4' },
    c: { body: sheet },
    d: {
      body: [{ type: 'linear', angle: 100, stops: [[sheet, '74%'], 'transparent'] }, dots, sheet],
      controls: { plate: sheet },
    },
  },
  dark: {
    page: { ground: '#0E0F0E' },
    common: {
      status: {
        done: '#81B699',
        onDone: '#151614',
        warning: '#F1D89E',
        onWarning: '#151614',
        error: '#B96558',
        onError: '#0B0706',
      },
      vars: { '--tk-sheet': '#1D1F1D', '--tk-carbon': '#E6E7E1' },
    },
    tones: { b: { body: '#474A45', onInk: '#1D1F1D' } },
  },
};
