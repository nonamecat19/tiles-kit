import type { Num, Percent, ThemeDefinition } from '../theme/types';

const spread: readonly [Percent, Percent] = ['130%', '130%'];
const top: readonly [Num, Num] = ['30%', 0];

export const silicone: ThemeDefinition = {
  name: 'silicone',
  label: 'Silicone',
  wall: {
    nest: 'inset',
    inset: 14,
    gap: 12,
    r: 42,
    corner: 'squircle',
    stiff: 190,
    damp: 0.48,
    stretch: 0.9,
    stagger: 14,
    ring: 5,
  },
  page: { ground: '#D8DED6', ink: '#1B2318', pick: '#1B2318' },
  type: {
    num: { font: ['Rubik', 'sans-serif'], weight: 400, space: -0.065 },
    font: ['Rubik', 'Segoe UI', 'sans-serif'],
    size: 16,
    weight: 400,
  },
  common: {
    pad: 26,
    hot: '#F0C64B',
    onHot: '#2A2000',
    status: {
      done: '#5CA477',
      onDone: '#141C11',
      warning: '#FCB44B',
      onWarning: '#2A1600',
      error: '#963828',
      onError: '#F6F8F1',
    },
    controls: { track: { r: 26 }, button: { r: 22 }, bar: { r: 22 } },
  },
  tile: {
    rim: {
      type: 'linear',
      angle: 170,
      stops: ['rgba(255,255,255,.34)', ['rgba(255,255,255,.04)', '45%'], 'rgba(0,0,0,.09)'],
    },
    shadow: [{ dy: 7, blur: 8, color: 'rgba(40,56,36,.2)' }],
    moving: { shadow: [{ dy: 6, color: 'rgba(40,56,36,.12)' }] },
  },
  tones: {
    a: {
      body: { type: 'radial', size: spread, at: top, stops: ['#55634B', '#414D39'] },
      ink: '#F6F8F1',
      onInk: '#414D39',
    },
    b: {
      body: { type: 'radial', size: spread, at: top, stops: ['#F9DB7C', '#EFC450'] },
      ink: '#2A2000',
      onInk: '#FBE9B0',
    },
    c: {
      body: { type: 'radial', size: spread, at: top, stops: ['#F8FAF5', '#EAEEE5'] },
      ink: '#1B2318',
      muted: '#52604B',
      onInk: '#fff',
    },
    d: {
      body: { type: 'radial', size: spread, at: top, stops: ['#C6D3BA', '#B0C0A2'] },
      ink: '#1B2318',
      muted: '#33422B',
    },
  },
  guest: {
    shadow: [
      { blur: 1.5, color: 'rgba(0,0,0,.5)' },
      { dy: 3, blur: 3, color: 'rgba(0,0,0,.22)' },
    ],
    moving: { shadow: [{ dy: 3, color: 'rgba(0,0,0,.18)' }] },
  },
  dark: {
    page: { ground: '#10140E', ink: '#F1F5EC', pick: '#F0C64B' },
    common: {
      status: {
        done: '#5EB388',
        onDone: '#141C11',
        warning: '#FFBD59',
        onWarning: '#2A1600',
        error: '#CA5745',
        onError: '#160502',
      },
    },
    tile: {
      rim: {
        type: 'linear',
        angle: 170,
        stops: ['rgba(255,255,255,.16)', ['rgba(255,255,255,.02)', '45%'], 'rgba(0,0,0,.2)'],
      },
    },
    tones: {
      a: {
        body: { type: 'radial', size: spread, at: top, stops: ['#E9F0DF', '#D2DDC6'] },
        ink: '#1B2318',
        onInk: '#E9F0DF',
      },
      c: {
        body: { type: 'radial', size: spread, at: top, stops: ['#2C3427', '#21281D'] },
        ink: '#F1F5EC',
        muted: '#B3C0A9',
        onInk: '#21281D',
      },
      d: {
        body: { type: 'radial', size: spread, at: top, stops: ['#4B5941', '#3A4632'] },
        ink: '#F1F5EC',
        muted: '#CEDAC4',
      },
    },
  },
};
