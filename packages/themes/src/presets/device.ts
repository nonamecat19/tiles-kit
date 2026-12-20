import type { Look, ThemeDefinition } from '../theme/types';

const still = 179.9;
const plate: Look = {
  body: { type: 'linear', stops: ['#ECEDEB', '#DADCDA'] },
  moving: { body: { type: 'linear', angle: still, stops: ['#ECEDEB', '#DADCDA'] } },
  ink: '#1A1D1F',
  muted: '#4F5557',
  onInk: '#ECEDEB',
};
const darkPlate: Look = {
  body: { type: 'linear', stops: ['#33393C', '#262A2D'] },
  moving: { body: { type: 'linear', angle: still, stops: ['#33393C', '#262A2D'] } },
  ink: '#ECEEEC',
  muted: '#AEB5B7',
  onInk: '#262A2D',
};

export const device: ThemeDefinition = {
  name: 'device',
  label: 'Device',
  wall: {
    nest: 'inset',
    inset: 10,
    gap: 10,
    r: 12,
    corner: 'round',
    stiff: 520,
    damp: 1,
    stretch: 0,
    stagger: 9,
    ring: 1.5,
  },
  page: { ground: '#C9CBCA', ink: '#1A1D1F', pick: '#C92A16' },
  type: {
    num: { font: ['Handjet', 'Martian Mono', 'monospace'], weight: 500, space: 0, scale: 0.86 },
    font: ['Martian Mono', 'ui-monospace', 'monospace'],
    size: 14,
    weight: 400,
  },
  common: {
    pad: 18,
    hot: '#FF4A2E',
    onHot: '#1A1D1F',
    status: {
      done: '#1BBF70',
      onDone: '#0B0D0E',
      warning: '#FFCD47',
      onWarning: '#1A1D1F',
      error: '#A91515',
      onError: '#FFFFFF',
    },
    controls: {
      track: { height: 14, r: 4, fill: '#0B0D0E', rangeHeight: 46 },
      thumb: {
        w: 26,
        h: 46,
        r: 6,
        fill: {
          type: 'linear',
          angle: 90,
          stops: [
            ['#2B2F31', '44%'],
            ['#FF4A2E', '44%', '56%'],
            ['#2B2F31', '56%'],
          ],
        },
        shadow: [{ dy: 3, blur: 5, color: 'rgba(0,0,0,.4)' }],
        x: 0,
      },
      bar: { r: 0 },
      button: { r: 6 },
      field: { fill: '#0B0D0E', ink: '#E8EAE8', shadow: [{ inset: true, dy: 2, blur: 5, spread: 1, color: '#000' }] },
      check: {
        shown: true,
        r: '50%',
        fill: '#B4B7B6',
        shadow: [{ inset: true, dy: 1, blur: 3, color: 'rgba(0,0,0,.4)' }],
        on: '#C92A16',
      },
    },
    press: { content: 2 },
  },
  tile: {
    shadow: [
      { dy: 2, blur: 1, color: 'rgba(20,24,26,.35)' },
      { dy: 7, blur: 7, color: 'rgba(20,24,26,.16)' },
    ],
    moving: { shadow: [{ dy: 3, color: 'rgba(20,24,26,.28)' }], rim: [] },
    rim: { type: 'linear', stops: ['#fff', ['rgba(255,255,255,.35)', '30%'], 'rgba(0,0,0,.12)'] },
  },
  tones: {
    a: {
      body: '#0B0D0E',
      controls: { button: { onInk: '#0B0D0E' } },
      ink: '#E8EAE8',
      rim: { type: 'linear', stops: ['#000', '#3A3F42'] },
      numInk: '#FF5A40',
    },
    b: {
      body: { type: 'linear', stops: ['#D23019', '#BC2612'] },
      moving: { body: { type: 'linear', angle: still, stops: ['#D23019', '#BC2612'] } },
      ink: '#fff',
      onInk: '#C92A16',
      rim: { type: 'linear', stops: ['rgba(255,255,255,.5)', 'rgba(0,0,0,.2)'] },
    },
    c: plate,
    d: plate,
  },
  dark: {
    page: { ground: '#121415', ink: '#ECEEEC', pick: '#FF5A40' },
    common: {
      status: {
        done: '#18C376',
        onDone: '#0B0D0E',
        warning: '#FFD254',
        onWarning: '#1A1D1F',
        error: '#B71A18',
        onError: '#FFFFFF',
      },
      controls: {
        thumb: {
          fill: {
            type: 'linear',
            angle: 90,
            stops: [
              ['#E4E6E3', '44%'],
              ['#E0361C', '44%', '56%'],
              ['#E4E6E3', '56%'],
            ],
          },
        },
        check: { fill: '#111314', on: '#111314' },
      },
    },
    tile: {
      shadow: [
        { dy: 2, blur: 1, color: 'rgba(0,0,0,.7)' },
        { dy: 8, blur: 8, color: 'rgba(0,0,0,.35)' },
      ],
      moving: { shadow: [{ dy: 3, color: 'rgba(0,0,0,.6)' }] },
      rim: { type: 'linear', stops: ['rgba(255,255,255,.24)', ['rgba(255,255,255,.05)', '30%'], 'rgba(0,0,0,.5)'] },
    },
    tones: {
      a: { body: '#060708', rim: { type: 'linear', stops: ['#000', '#3A3F42'] } },
      c: darkPlate,
      d: darkPlate,
    },
  },
};
