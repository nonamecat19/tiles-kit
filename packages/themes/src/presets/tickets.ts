import type { Gradient, Stop, ThemeDefinition } from '../theme/types';

const paper = 'var(--tk-paper)';
const ground = 'var(--tk-ground)';

const left: Gradient = {
  type: 'radial',
  shape: 'circle',
  at: [0, '50%'],
  stops: [
    [ground, 0, 9],
    ['transparent', 9.5],
  ],
};
const right: Gradient = {
  type: 'radial',
  shape: 'circle',
  at: ['100%', '50%'],
  stops: [
    [ground, 0, 9],
    ['transparent', 9.5],
  ],
};
const dashes: readonly Stop[] = [
  [ground, 0, 6],
  ['transparent', 6, 12],
];

export const tickets: ThemeDefinition = {
  name: 'tickets',
  label: 'Tickets',
  wall: {
    nest: 'inset',
    inset: 0,
    gap: 9,
    r: 14,
    corner: 'round',
    stiff: 340,
    damp: 0.82,
    stretch: 0.1,
    stagger: 20,
    ring: 0,
  },
  page: {
    ground: '#DCE2E4',
    ink: '#1D2A44',
    pick: '#1D2A44',
    shadow: [{ dy: 2, blur: 2, color: 'rgba(29,42,68,.2)' }],
    moving: { shadow: [{ dy: 2, color: 'rgba(29,42,68,.16)' }] },
  },
  type: {
    font: ['Bitter', 'Georgia', 'serif'],
    size: 16,
    weight: 500,
    num: { font: ['Bitter', 'serif'], weight: 500, space: -0.06, scale: 0.94 },
  },
  common: {
    pad: 24,
    hot: '#EF5136',
    onHot: '#2B0500',
    status: {
      done: '#54A983',
      onDone: '#0F2A1B',
      warning: '#F8CA6A',
      onWarning: '#2A1C00',
      error: '#A1252F',
      onError: '#FFFFFF',
    },
    controls: { track: { height: 36, r: 4 }, thumb: { h: 20 }, button: { r: 6 }, bar: { r: 2 } },
  },
  tile: { body: [left, right, paper] },
  tones: {
    a: { vars: { '--tk-paper': '#23345A' }, ink: '#F5F7FC', onInk: '#23345A' },
    b: { vars: { '--tk-paper': '#F9B9C3' }, ink: '#3A0D18', onInk: '#FDE3E7' },
    c: { vars: { '--tk-paper': '#FCFCF9' }, ink: '#1D2A44', muted: '#4D5A74' },
    d: { vars: { '--tk-paper': '#B9DFCC' }, ink: '#12301F', muted: '#2A4C39' },
  },
  guest: {
    body: [
      {
        paint: { type: 'linear', angle: 90, repeat: true, stops: dashes },
        position: [0, 0],
        size: ['100%', 3],
        tiled: false,
      },
      {
        paint: { type: 'linear', angle: 0, repeat: true, stops: dashes },
        position: [0, 0],
        size: [3, '100%'],
        tiled: false,
      },
      paper,
    ],
  },
  dark: {
    page: { ground: '#10141C', ink: '#F5F7FC', pick: '#F9B9C3' },
    common: {
      status: {
        done: '#6BBF99',
        onDone: '#0F2A1B',
        warning: '#FBD276',
        onWarning: '#2A1C00',
        error: '#B32C3B',
        onError: '#FFFFFF',
      },
    },
    tones: {
      a: { vars: { '--tk-paper': '#EDEFF4' }, ink: '#1D2A44', onInk: '#EDEFF4' },
      b: { vars: { '--tk-paper': '#E493A1' }, ink: '#2B0610', onInk: '#FBD9DF' },
      c: { vars: { '--tk-paper': '#242C3E' }, ink: '#F5F7FC', muted: '#B7C0D3' },
      d: { vars: { '--tk-paper': '#2C5743' }, ink: '#F1FAF5', muted: '#C5DDD0' },
    },
  },
};
