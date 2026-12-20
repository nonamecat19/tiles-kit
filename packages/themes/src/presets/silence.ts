import type { ThemeDefinition } from '../theme/types';

export const silence: ThemeDefinition = {
  name: 'silence',
  label: 'Silence',
  wall: { nest: 'plain', gap: 10, r: 32, corner: 'squircle', stiff: 240, damp: 0.95, stretch: 0.35, stagger: 10 },
  page: { ground: '#FFFFFF', ink: '#0E0E0E', pick: '#0E0E0E' },
  type: {
    num: { font: ['Onest', 'sans-serif'], weight: 400, space: -0.075, scale: 0.94 },
    font: ['Onest', 'Segoe UI', 'sans-serif'],
    size: 16,
  },
  common: {
    pad: 24,
    hot: '#FF4B1F',
    onHot: '#fff',
    status: {
      done: '#60A682',
      onDone: '#0E0E0E',
      warning: '#F1CC74',
      onWarning: '#0E0E0E',
      error: '#983432',
      onError: '#FFFFFF',
    },
    controls: {
      button: { onHot: '#0E0E0E', r: 22 },
      track: { height: 8, r: 4, rangeHeight: 44 },
      thumb: { w: 28, h: 28, r: 14, fill: '#0E0E0E', x: 0 },
      bar: { r: 12 },
    },
  },
  tones: {
    a: { body: '#0E0E0E', ink: '#fff', onInk: '#0E0E0E' },
    b: { body: '#E2E2DF', ink: '#0E0E0E', onInk: '#fff' },
    c: { body: '#F4F4F2', ink: '#0E0E0E', muted: '#5F5F5B' },
    d: { body: '#ECECE9', ink: '#0E0E0E', muted: '#5A5A56' },
  },
  dark: {
    page: { ground: '#000', ink: '#fff', pick: '#fff' },
    common: {
      status: {
        done: '#72BE96',
        onDone: '#0E0E0E',
        warning: '#F8D788',
        onWarning: '#0E0E0E',
        error: '#CE5855',
        onError: '#080808',
      },
      controls: { thumb: { fill: '#fff' } },
    },
    tones: {
      a: { body: '#F4F4F2', ink: '#0E0E0E', onInk: '#F4F4F2' },
      b: { body: '#333331', ink: '#fff', onInk: '#0E0E0E' },
      c: { body: '#141413', ink: '#fff', muted: '#A5A5A0' },
      d: { body: '#1F1F1D', ink: '#fff', muted: '#B0B0AA' },
    },
  },
};
