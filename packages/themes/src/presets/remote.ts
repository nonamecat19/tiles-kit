import type { Gradient, Num, Percent, ThemeDefinition } from '../theme/types';

const spread: readonly [Percent, Percent] = ['120%', '120%'];
const high: readonly [Num, Num] = ['34%', '20%'];
const red: Gradient = {
  type: 'radial',
  size: spread,
  at: high,
  stops: ['#E9785B', ['#CC4A2D', '52%'], '#A4341B'],
};

export const remote: ThemeDefinition = {
  name: 'remote',
  label: 'Remote',
  wall: {
    nest: 'inset',
    inset: 14,
    seat: 'round',
    gap: 10,
    r: 26,
    corner: 'round',
    stiff: 420,
    damp: 0.9,
    stretch: 0.05,
    stagger: 10,
    ring: 1.2,
  },
  page: { ground: '#CFD1CC', ink: '#17181A', pick: '#17181A' },
  type: {
    num: { font: ['Golos Text', 'sans-serif'], weight: 400, space: -0.075, scale: 0.94 },
    font: ['Golos Text', 'Segoe UI', 'sans-serif'],
    size: 16,
    weight: 500,
  },
  common: {
    pad: 24,
    hot: '#CF4A2C',
    onHot: '#fff',
    status: {
      done: '#51A67C',
      onDone: '#0F1A13',
      warning: '#F9C555',
      onWarning: '#241800',
      error: '#972620',
      onError: '#FFFFFF',
    },
    controls: {
      track: { height: 12, r: 6, fill: '#B9BBB5', rangeHeight: 50 },
      thumb: {
        w: 46,
        h: 46,
        r: 23,
        fill: {
          type: 'radial',
          shape: 'circle',
          at: ['36%', '26%'],
          stops: ['#55585B', ['#26282A', '58%'], '#17181A'],
        },
        shadow: [{ dy: 4, blur: 6, color: 'rgba(0,0,0,.35)' }],
        x: 0,
      },
      button: { r: 22 },
      bar: { r: 20 },
    },
  },
  tile: {
    rim: { type: 'linear', stops: ['rgba(255,255,255,.55)', ['rgba(255,255,255,0)', '40%'], 'rgba(0,0,0,.12)'] },
    moving: { rim: [], shadow: [{ dy: 3, color: 'rgba(24,26,24,.16)' }] },
    shadow: [{ dy: 3, blur: 4, color: 'rgba(24,26,24,.22)' }],
    press: { shadow: [{ blur: 1, color: 'rgba(0,0,0,.7)' }] },
  },
  tones: {
    a: {
      body: '#222426',
      ink: '#F3F3EF',
      onInk: '#222426',
      rim: { type: 'linear', stops: ['rgba(255,255,255,.25)', ['rgba(255,255,255,0)', '40%']] },
    },
    b: { body: '#E3AB33', ink: '#241800', onInk: '#F6DDA3' },
    c: { body: '#F4F3EF', ink: '#17181A', muted: '#55585A' },
    d: { body: '#DFE0DA', ink: '#17181A', muted: '#4B4E50' },
  },
  guest: {
    rim: [],
    shadow: [
      { blur: 1, color: 'rgba(0,0,0,.65)' },
      { dy: 4, blur: 4, color: 'rgba(0,0,0,.3)' },
    ],
    moving: { shadow: [{ dy: 4, color: 'rgba(0,0,0,.24)' }] },
  },
  guestTones: {
    a: {
      body: {
        type: 'radial',
        size: spread,
        at: high,
        stops: ['#5C6063', ['#292B2D', '52%'], '#141516'],
      },
    },
    b: {
      body: {
        type: 'radial',
        size: spread,
        at: ['34%', '14%'],
        stops: ['#FFDE8E', ['#E8AE34', '52%'], '#C68B14'],
      },
    },
    c: {
      body: red,
      ink: '#fff',
    },
  },
  dark: {
    page: { ground: '#0C0D0D', ink: '#F3F3EF', pick: '#E3AB33' },
    common: {
      status: {
        done: '#67BC91',
        onDone: '#0F1A13',
        warning: '#FDCD62',
        onWarning: '#241800',
        error: '#AE2E2A',
        onError: '#FFFFFF',
      },
      controls: {
        track: { fill: '#0C0D0D' },
        thumb: {
          fill: { type: 'radial', shape: 'circle', at: ['36%', '26%'], stops: ['#fff', ['#DEDDD7', '58%'], '#B9B8B1'] },
        },
      },
    },
    tile: { rim: { type: 'linear', stops: ['rgba(255,255,255,.16)', ['rgba(255,255,255,0)', '40%']] } },
    tones: {
      a: { body: '#ECEBE6', ink: '#17181A', onInk: '#ECEBE6' },
      c: { body: '#232527', ink: '#F3F3EF', muted: '#B6B8B6' },
      d: { body: '#34373A', ink: '#F3F3EF', muted: '#CBCDCA' },
    },
    guest: { rim: [] },
    guestTones: {
      a: {
        body: {
          type: 'radial',
          size: spread,
          at: high,
          stops: ['#fff', ['#E4E3DD', '52%'], '#BDBCB5'],
        },
      },
      c: {
        body: red,
        ink: '#fff',
      },
    },
  },
};
