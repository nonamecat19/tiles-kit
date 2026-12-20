import type { ThemeDefinition } from '../theme/types';

const slope = 170;

export const noon: ThemeDefinition = {
  name: 'noon',
  label: 'Noon',
  wall: { gap: 22, r: 8, corner: 'round', stiff: 200, damp: 0.94, stretch: 0.45, stagger: 20, ring: 0 },
  page: {
    ground: '#F1C7B0',
    ink: '#34120F',
    pick: '#34120F',
    shadow: [{ dx: { base: 9, mx: -13 }, dy: { base: 11, my: -9 }, color: 'var(--tk-sun)' }],
  },
  type: {
    num: { font: ['Montserrat', 'sans-serif'], weight: 600, space: -0.075, scale: 0.86 },
    font: ['Montserrat', 'Segoe UI', 'sans-serif'],
    size: 15,
    weight: 600,
  },
  common: {
    hot: '#C42A5E',
    onHot: '#fff',
    status: {
      done: '#3BAC88',
      onDone: '#1B1B33',
      warning: '#F6D236',
      onWarning: '#34120F',
      error: '#A5280E',
      onError: '#FFFFFF',
    },
    vars: { '--tk-sun': 'rgba(120,42,34,.42)' },
    controls: { track: { r: 0 }, button: { r: 4 }, bar: { r: 0 } },
  },
  tones: {
    a: {
      body: { type: 'linear', angle: slope, stops: ['#CE3368', '#BD2558'] },
      ink: '#fff',
      onInk: '#BD2558',
      hot: '#FFC24D',
      controls: { button: { onHot: '#34120F' } },
    },
    b: { body: { type: 'linear', angle: slope, stops: ['#FFB843', '#F6A425'] }, ink: '#34120F', onInk: '#FFB843' },
    c: {
      body: { type: 'linear', angle: slope, stops: ['#FFFAF4', '#FBEFE4'] },
      ink: '#34120F',
      muted: '#74463C',
      onInk: '#FFFAF4',
    },
    d: { body: { type: 'linear', angle: slope, stops: ['#A9B8EA', '#97A8E0'] }, ink: '#171C48', muted: '#2B326B' },
  },
  dark: {
    page: { ground: '#262A52', ink: '#F6EFFF', pick: '#FFB843' },
    common: {
      status: {
        done: '#51BF9A',
        onDone: '#101634',
        warning: '#F7E36D',
        onWarning: '#34120F',
        error: '#DC4B33',
        onError: '#1A0403',
      },
      vars: { '--tk-sun': 'rgba(6,8,28,.62)' },
      hot: '#FFB843',
      onHot: '#34120F',
    },
    tones: {
      a: { body: { type: 'linear', angle: slope, stops: ['#A32B5C', '#8C2150'] } },
      b: { body: { type: 'linear', angle: slope, stops: ['#E09A3A', '#CC8527'] }, ink: '#260B08' },
      c: {
        body: { type: 'linear', angle: slope, stops: ['#4A5088', '#3F4579'] },
        ink: '#F8F4FF',
        muted: '#D4D2F0',
        onInk: '#3F4579',
      },
      d: {
        body: { type: 'linear', angle: slope, stops: ['#6471B9', '#5A67B0'] },
        controls: { tint: 'rgba(0,0,0,.14)' },
        ink: '#fff',
        muted: '#fff',
      },
    },
  },
};
