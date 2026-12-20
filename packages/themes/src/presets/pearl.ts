import type { Pointer, ThemeDefinition } from '../theme/types';

const light: readonly [Pointer, Pointer] = [
  { pointer: 'x', rest: '20%' },
  { pointer: 'y', rest: '0%' },
];

export const pearl: ThemeDefinition = {
  name: 'pearl',
  label: 'Pearl',
  wall: { gap: 14, r: 38, corner: 'squircle', stiff: 95, damp: 0.84, stretch: 0.8, stagger: 26, tilt: 3, ring: 2 },
  page: { ground: '#E9E8EE', ink: '#1D1B2B', pick: '#1D1B2B' },
  type: {
    num: { font: ['Unbounded', 'sans-serif'], weight: 300, space: -0.07, scale: 0.7 },
    font: ['Onest', 'Segoe UI', 'sans-serif'],
    size: 16,
    weight: 400,
  },
  common: {
    pad: 24,
    ink: '#1D1B2B',
    muted: '#46435A',
    onInk: '#fff',
    hot: '#1D1B2B',
    onHot: '#fff',
    status: {
      done: '#51BF9A',
      onDone: '#1D1B2B',
      warning: '#FDD583',
      onWarning: '#1D1B2B',
      error: '#C0304A',
      onError: '#FFFFFF',
    },
    controls: {
      track: { height: 44, r: 22 },
      thumb: { w: 36, h: 36, r: 18, fill: '#fff', x: -4 },
      button: { r: 20 },
      bar: { r: 16, fill: 'rgba(29,27,43,.18)', hot: '#1D1B2B' },
    },
  },
  tile: {
    rim: {
      type: 'radial',
      shape: 'circle',
      size: [320],
      at: light,
      stops: ['#fff', ['rgba(255,255,255,.35)', '70%']],
    },
    shadow: [{ dy: 10, blur: 14, color: 'rgba(70,60,110,.14)' }],
    moving: { shadow: [{ dy: 6, color: 'rgba(70,60,110,.08)' }] },
  },
  tones: {
    a: {
      body: {
        type: 'conic',
        from: { base: 210, mx: 70, my: 40 },
        at: ['78%', '112%'],
        stops: ['#B9C8FF', '#D9B8FF', '#FFB9D6', '#FFD6B0', '#C4F3DA', '#AEE6FF', '#B9C8FF'],
      },
      moving: {
        body: { type: 'linear', angle: 74, stops: ['#DDB8FB', ['#FFB9D6', '52%'], ['#FFD3B6', '88%'], '#E6E2C2'] },
      },
    },
    b: {
      body: {
        type: 'conic',
        from: { base: 30, mx: 70, my: 40 },
        at: ['110%', 0],
        stops: ['#FFD9B8', '#FFBFCB', '#E6C2FF', '#FFD9B8'],
      },
      moving: { body: { type: 'linear', angle: 155, stops: ['#E6C2FF', ['#EFC1EC', '45%'], '#FBC0D3'] } },
    },
    c: {
      body: {
        type: 'conic',
        from: { base: 120, mx: 70, my: 40 },
        at: [0, '110%'],
        stops: ['#FFFFFF', '#EEF6FF', '#F8EDFF', '#FFF5EC', '#EDFFF7', '#FFFFFF'],
      },
      moving: { body: { type: 'linear', angle: 130, stops: ['#FBF9F1', ['#EDFFF7', '45%'], '#FCFFFE'] } },
    },
    d: {
      body: {
        type: 'conic',
        from: { base: 300, mx: 70, my: 40 },
        at: ['100%', '100%'],
        stops: ['#BDF0E2', '#BFDFFF', '#D8CCFF', '#F9CDE9', '#BDF0E2'],
      },
      moving: { body: { type: 'linear', angle: 72, stops: ['#CDE1E3', ['#BDF0E2', '58%'], '#BEE3F6'] } },
    },
  },
  dark: {
    page: { ground: '#0E0D15', ink: '#F7F5FF', pick: '#F7F5FF' },
    common: {
      status: {
        done: '#5BC4A3',
        onDone: '#17151F',
        warning: '#FCDE97',
        onWarning: '#17151F',
        error: '#DD5A6D',
        onError: '#0E0C14',
      },
      ink: '#F7F5FF',
      muted: '#D2CEE4',
      onInk: '#17151F',
      hot: '#F7F5FF',
      onHot: '#17151F',
      controls: { thumb: { fill: '#17151F' }, bar: { fill: 'rgba(255,255,255,.24)', hot: '#F7F5FF' } },
    },
    tile: {
      rim: {
        type: 'radial',
        shape: 'circle',
        size: [320],
        at: light,
        stops: ['rgba(255,255,255,.75)', ['rgba(255,255,255,.1)', '70%']],
      },
      shadow: [{ dy: 10, blur: 14, color: 'rgba(0,0,0,.5)' }],
      moving: { shadow: [{ dy: 6, color: 'rgba(0,0,0,.35)' }] },
    },
    tones: {
      a: {
        body: {
          type: 'conic',
          from: { base: 210, mx: 70, my: 40 },
          at: ['78%', '112%'],
          stops: ['#36407F', '#5B3A86', '#833B62', '#7A4B32', '#2C6B58', '#28607F', '#36407F'],
        },
        moving: {
          body: { type: 'linear', angle: 74, stops: ['#5A3A86', ['#833B62', '52%'], ['#7A4B32', '88%'], '#45604A'] },
        },
      },
      b: {
        body: {
          type: 'conic',
          from: { base: 30, mx: 70, my: 40 },
          at: ['110%', 0],
          stops: ['#7A4B32', '#833B58', '#593E86', '#7A4B32'],
        },
        moving: { body: { type: 'linear', angle: 155, stops: ['#593E86', ['#6B3D74', '45%'], '#7B3C5E'] } },
      },
      c: {
        body: {
          type: 'conic',
          from: { base: 120, mx: 70, my: 40 },
          at: [0, '110%'],
          stops: ['#24222F', '#232C3C', '#30263D', '#332A2A', '#22312F', '#24222F'],
        },
        moving: { body: { type: 'linear', angle: 130, stops: ['#302B29', ['#22312F', '45%'], '#23262F'] } },
      },
      d: {
        body: {
          type: 'conic',
          from: { base: 300, mx: 70, my: 40 },
          at: ['100%', '100%'],
          stops: ['#1F5E54', '#264F7D', '#443A7C', '#6B3A5E', '#1F5E54'],
        },
        moving: { body: { type: 'linear', angle: 72, stops: ['#3C5259', ['#1F5E54', '58%'], '#24556E'] } },
      },
    },
  },
};
