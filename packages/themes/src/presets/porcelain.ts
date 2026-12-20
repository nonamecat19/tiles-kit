import type { Look, ThemeDefinition } from '../theme/types';

const raised: Look = {
  body: { type: 'linear', angle: 165, stops: ['#FCFDFD', '#E9EDF0'] },
  ink: '#18222B',
  muted: '#4B5966',
  onInk: '#fff',
  rim: { type: 'linear', angle: 165, stops: ['#fff', ['rgba(255,255,255,0)', '45%'], 'rgba(120,140,160,.22)'] },
  shadow: [
    { dx: -5, dy: -6, blur: 7, color: 'rgba(255,255,255,.95)' },
    { dx: 7, dy: 10, blur: 11, color: 'rgba(84,104,124,.3)' },
  ],
  moving: { shadow: [{ dx: 5, dy: 7, color: 'rgba(84,104,124,.16)' }] },
};
const darkRaised: Look = {
  body: { type: 'linear', angle: 165, stops: ['#2F373E', '#20262B'] },
  ink: '#EDF1F4',
  muted: '#AEB9C3',
  onInk: '#20262B',
  rim: { type: 'linear', angle: 165, stops: ['rgba(255,255,255,.22)', ['transparent', '45%']] },
  shadow: [
    { dx: -4, dy: -5, blur: 7, color: 'rgba(80,95,110,.2)' },
    { dx: 7, dy: 10, blur: 11, color: 'rgba(0,0,0,.5)' },
  ],
  moving: { shadow: [{ dx: 5, dy: 7, color: 'rgba(0,0,0,.28)' }] },
};

export const porcelain: ThemeDefinition = {
  name: 'porcelain',
  label: 'Porcelain',
  wall: {
    nest: 'inset',
    inset: 14,
    gap: 16,
    r: 26,
    corner: 'squircle',
    stiff: 320,
    damp: 0.92,
    stretch: 0.2,
    stagger: 10,
    ring: 2,
  },
  page: { ground: '#E4E8EB', ink: '#18222B', pick: '#2348C6' },
  type: {
    num: { font: ['Jura', 'sans-serif'], weight: 400, space: -0.05, scale: 0.92 },
    font: ['Onest', 'Segoe UI', 'sans-serif'],
    size: 16,
    weight: 400,
  },
  common: {
    hot: '#2348C6',
    onHot: '#fff',
    status: {
      done: '#3CAE93',
      onDone: '#0F211D',
      warning: '#F8CF6D',
      onWarning: '#18222B',
      error: '#AE2134',
      onError: '#FFFFFF',
    },
    controls: {
      track: { height: 26, r: 13, fill: { type: 'linear', stops: ['#C6CED5', '#DBE1E6'] }, rangeHeight: 44 },
      thumb: {
        w: 44,
        h: 44,
        r: 22,
        fill: { type: 'linear', stops: ['#fff', '#DCE2E7'] },
        shadow: [{ dy: 4, blur: 8, color: 'rgba(50,70,90,.4)' }],
        x: 0,
      },
      button: { r: 14 },
      bar: { r: 12 },
    },
  },
  tones: {
    a: {
      body: { type: 'linear', angle: 170, stops: ['#C9D1D8', ['#DDE3E7', '34%'], '#E3E8EC'] },
      ink: '#18222B',
      muted: '#3F4C58',
      onInk: '#fff',
      rim: { type: 'linear', angle: 170, stops: ['rgba(70,90,110,.5)', ['rgba(120,140,160,.12)', '40%'], '#fff'] },
    },
    b: {
      body: { type: 'linear', angle: 165, stops: ['#3560E0', '#1B3DB0'] },
      ink: '#fff',
      onInk: '#1B3DB0',
      rim: { type: 'linear', angle: 165, stops: ['rgba(255,255,255,.65)', ['transparent', '45%']] },
      shadow: [
        { dx: -4, dy: -5, blur: 6, color: 'rgba(255,255,255,.8)' },
        { dx: 6, dy: 10, blur: 11, color: 'rgba(30,60,160,.38)' },
      ],
      moving: { shadow: [{ dx: 5, dy: 7, color: 'rgba(30,60,160,.2)' }] },
    },
    c: raised,
    d: raised,
  },
  dark: {
    page: { ground: '#1D2227', ink: '#EDF1F4', pick: '#7D9BFF' },
    common: {
      status: {
        done: '#52C5A6',
        onDone: '#0B1713',
        warning: '#FBDB86',
        onWarning: '#1C1A10',
        error: '#E1505F',
        onError: '#17030A',
      },
      hot: '#7D9BFF',
      onHot: '#0B1638',
      controls: {
        track: { fill: { type: 'linear', stops: ['#0E1114', '#1A1F23'] } },
        thumb: {
          fill: { type: 'linear', stops: ['#59636D', '#353D45'] },
          shadow: [{ dy: 4, blur: 8, color: 'rgba(0,0,0,.6)' }],
        },
      },
    },
    tones: {
      a: {
        body: { type: 'linear', angle: 170, stops: ['#0D1013', ['#171B1F', '40%'], '#1A1F23'] },
        ink: '#EDF1F4',
        muted: '#AEB9C3',
        onInk: '#171B1F',
        rim: { type: 'linear', angle: 170, stops: ['#000', ['rgba(0,0,0,.2)', '40%'], 'rgba(255,255,255,.16)'] },
      },
      b: {
        rim: { type: 'linear', angle: 165, stops: ['rgba(255,255,255,.4)', ['transparent', '45%']] },
        shadow: [{ dx: 6, dy: 10, blur: 11, color: 'rgba(0,0,0,.5)' }],
        moving: { shadow: [{ dx: 5, dy: 7, color: 'rgba(0,0,0,.28)' }] },
      },
      c: darkRaised,
      d: darkRaised,
    },
  },
};
