import type { Num, Percent, Stop, ThemeDefinition } from '../theme/types';

const side = 'var(--tk-side)';
const still = 179.9;
const spread: readonly [Percent, Percent] = ['110%', '120%'];
const top: readonly [Num, Num] = ['50%', 0];
const edge: readonly Stop[] = ['rgba(255,255,255,.8)', ['rgba(255,255,255,.12)', '55%'], 'rgba(255,255,255,.3)'];
const darkEdge: readonly Stop[] = ['rgba(255,255,255,.3)', ['rgba(255,255,255,.03)', '55%'], 'rgba(255,255,255,.1)'];

export const keys: ThemeDefinition = {
  name: 'keys',
  label: 'Keys',
  wall: { nest: 'plain', gap: 14, r: 20, corner: 'squircle', stiff: 460, damp: 0.72, stretch: 0, stagger: 12, ring: 2 },
  page: { ground: '#AEB9B5', ink: '#1B2422', pick: '#1B2422' },
  type: {
    num: { font: ['Nunito', 'sans-serif'], weight: 700, space: -0.05 },
    font: ['Nunito', 'Segoe UI', 'sans-serif'],
    size: 17,
    weight: 700,
  },
  common: {
    hot: '#F27A56',
    onHot: '#2B0A00',
    status: {
      done: '#51AC8C',
      onDone: '#16211D',
      warning: '#F8CF6D',
      onWarning: '#2A1C00',
      error: '#A6302E',
      onError: '#FFFFFF',
    },
    controls: {
      button: { r: 12 },
      field: { shadow: [{ inset: true, dy: 4, blur: 5, color: 'rgba(20,34,30,.3)' }] },
      bar: { r: 10 },
      track: { height: 22, r: 11, fill: '#8B9793', rangeHeight: 50 },
      thumb: {
        w: 48,
        h: 40,
        r: 12,
        fill: { type: 'linear', stops: ['#FDFCF8', '#E4E1D7'] },
        shadow: [
          { dy: 5, color: '#B9B5A8' },
          { dy: 8, blur: 6, color: 'rgba(0,0,0,.3)' },
        ],
        x: 0,
        y: -3,
      },
    },
  },
  tile: {
    rim: { type: 'linear', stops: edge },
    moving: {
      rim: {
        type: 'linear',
        angle: still,
        stops: edge,
      },
      shadow: [{ dy: 8, color: side }],
    },
    shadow: [
      { dy: 4, color: side },
      { dy: 4, color: side },
      { dy: 5, blur: 4, color: 'rgba(20,34,30,.32)' },
    ],
    press: {
      seconds: 0.09,
      tile: 6,
      shadow: [
        { dy: 2, color: side },
        { dy: 1, blur: 2, color: 'rgba(20,34,30,.4)' },
      ],
    },
  },
  tones: {
    a: {
      vars: { '--tk-side': '#1C2322' },
      body: { type: 'radial', size: spread, at: top, stops: ['#4C5755', '#384240'] },
      ink: '#F4F5F0',
      onInk: '#384240',
    },
    b: {
      vars: { '--tk-side': '#B4472A' },
      body: { type: 'radial', size: spread, at: top, stops: ['#FF9A78', '#F27A56'] },
      ink: '#2B0A00',
      onInk: '#FF9A78',
    },
    c: {
      vars: { '--tk-side': '#BDB9AC' },
      body: { type: 'radial', size: spread, at: top, stops: ['#FDFCF8', '#EFECE2'] },
      ink: '#1B2422',
      muted: '#55605C',
      onInk: '#FDFCF8',
    },
    d: {
      vars: { '--tk-side': '#7F958B' },
      body: { type: 'radial', size: spread, at: top, stops: ['#CFDDD5', '#B5C8BE'] },
      ink: '#16211D',
      muted: '#33443D',
    },
  },
  dark: {
    page: { ground: '#141817', ink: '#F1F3EE', pick: '#FF9A78' },
    common: {
      status: {
        done: '#6ABE9F',
        onDone: '#16211D',
        warning: '#FCD679',
        onWarning: '#2A1C00',
        error: '#D64F4E',
        onError: '#180303',
      },
      controls: {
        track: { fill: '#0C0F0E' },
        thumb: {
          fill: { type: 'linear', stops: ['#5B6764', '#424C4A'] },
          shadow: [
            { dy: 5, color: '#262D2C' },
            { dy: 8, blur: 6, color: 'rgba(0,0,0,.5)' },
          ],
        },
      },
    },
    tile: {
      rim: {
        type: 'linear',
        stops: darkEdge,
      },
      moving: {
        rim: {
          type: 'linear',
          angle: still,
          stops: darkEdge,
        },
      },
    },
    tones: {
      a: {
        vars: { '--tk-side': '#A8A598' },
        body: { type: 'radial', size: spread, at: top, stops: ['#FBFAF5', '#E6E3D8'] },
        ink: '#1B2422',
        onInk: '#FBFAF5',
      },
      c: {
        vars: { '--tk-side': '#1A1F1E' },
        body: { type: 'radial', size: spread, at: top, stops: ['#3E4745', '#2F3735'] },
        ink: '#F1F3EE',
        muted: '#B7C1BC',
        onInk: '#2F3735',
      },
      d: {
        vars: { '--tk-side': '#293A33' },
        body: { type: 'radial', size: spread, at: top, stops: ['#56705F', '#435A4D'] },
        ink: '#F4F7F3',
        muted: '#DCE7E0',
      },
    },
  },
};
