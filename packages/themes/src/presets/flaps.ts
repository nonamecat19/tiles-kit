import type { Gradient, Stop, ThemeDefinition } from '../theme/types';

const ground = 'var(--tk-ground)';
const still = 179.9;

const left: Gradient = {
  type: 'radial',
  shape: 'circle',
  at: [0, '50%'],
  stops: [
    [ground, 0, 5],
    ['transparent', 5.5],
  ],
};
const right: Gradient = {
  type: 'radial',
  shape: 'circle',
  at: ['100%', '50%'],
  stops: [
    [ground, 0, 5],
    ['transparent', 5.5],
  ],
};
const hinge: Gradient = {
  type: 'linear',
  stops: [
    ['transparent', { base: -1, pct: 50 }],
    ['rgba(0,0,0,.75)', { base: -1, pct: 50 }, { base: 1, pct: 50 }],
    ['transparent', { base: 1, pct: 50 }],
  ],
};

const split: readonly Stop[] = [
  'rgba(255,255,255,.07)',
  ['rgba(0,0,0,.16)', '50%'],
  ['rgba(255,255,255,.08)', '50%'],
  'rgba(255,255,255,0)',
];

export const flaps: ThemeDefinition = {
  name: 'flaps',
  label: 'Flaps',
  wall: {
    nest: 'plain',
    gap: 6,
    r: 9,
    corner: 'round',
    stiff: 700,
    damp: 1,
    stretch: 0,
    stagger: 46,
    travel: 'fold',
    ring: 1,
  },
  page: { ground: '#C5C9C8', ink: '#111314', pick: '#111314' },
  type: {
    num: { font: ['Fira Sans Condensed', 'sans-serif'], weight: 500, space: -0.03 },
    font: ['Fira Sans', 'Segoe UI', 'sans-serif'],
    size: 16,
  },
  common: {
    hot: '#FFCF2E',
    onHot: '#1A1400',
    status: {
      done: '#31A773',
      onDone: '#0C1510',
      warning: '#FFAE41',
      onWarning: '#1A1000',
      error: '#A51F1B',
      onError: '#FFFFFF',
    },
    controls: { track: { r: 4 }, button: { r: 5 }, bar: { r: 2 } },
  },
  tile: {
    rim: { type: 'linear', stops: ['rgba(255,255,255,.3)', 'rgba(0,0,0,.2)'] },
    moving: { rim: [], shadow: [{ dy: 2, color: 'rgba(0,0,0,.28)' }] },
    shadow: [{ dy: 2, blur: 2, color: 'rgba(0,0,0,.35)' }],
  },
  tones: {
    a: {
      body: [left, right, hinge, { type: 'linear', stops: split }, '#1B1D1E'],
      moving: { body: [left, right, hinge, { type: 'linear', angle: still, stops: split }, '#1B1D1E'] },
      ink: '#F6F6F1',
      onInk: '#1B1D1E',
    },
    b: {
      ink: '#1A1400',
      onInk: '#FFE48A',
      body: { type: 'linear', stops: ['#FFD84F', '#FAC71C'] },
      moving: { body: { type: 'linear', angle: still, stops: ['#FFD84F', '#FAC71C'] } },
    },
    c: {
      body: { type: 'linear', stops: ['#F7F7F3', '#E9EAE5'] },
      moving: { body: { type: 'linear', angle: still, stops: ['#F7F7F3', '#E9EAE5'] } },
      ink: '#111314',
      muted: '#4C5152',
      onInk: '#fff',
      hot: '#111314',
      onHot: '#FFCF2E',
    },
    d: {
      body: { type: 'linear', stops: ['#383C3E', '#2D3032'] },
      moving: { body: { type: 'linear', angle: still, stops: ['#383C3E', '#2D3032'] } },
      controls: { button: { onInk: '#2D3032' } },
      ink: '#F6F6F1',
      muted: '#C6CACA',
    },
  },
  guestTones: {
    a: {
      body: { type: 'linear', stops: ['#2A2D2E', '#1B1D1E'] },
      moving: { body: { type: 'linear', angle: still, stops: ['#2A2D2E', '#1B1D1E'] } },
    },
  },
  dark: {
    page: { ground: '#000', ink: '#F6F6F1', pick: '#FFCF2E' },
    common: {
      status: {
        done: '#3BB388',
        onDone: '#0C1510',
        warning: '#FEB858',
        onWarning: '#1A1000',
        error: '#DC4036',
        onError: '#0E0100',
      },
    },
    tones: {
      c: {
        ink: '#F6F6F1',
        muted: '#C6CACA',
        onInk: '#1B1D1E',
        hot: '#FFCF2E',
        onHot: '#1A1400',
        body: { type: 'linear', stops: ['#232627', '#191B1C'] },
        moving: { body: { type: 'linear', angle: still, stops: ['#232627', '#191B1C'] } },
      },
    },
  },
};
