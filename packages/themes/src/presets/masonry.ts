import type { ThemeDefinition } from '../theme/types';

export const masonry: ThemeDefinition = {
  name: 'masonry',
  label: 'Masonry',
  wall: { gap: 12, r: 34, corner: 'squircle', stiff: 170, damp: 0.76, stretch: 0.9, stagger: 14 },
  page: { ground: '#D5DCD8', ink: '#10201A', pick: '#10201A' },
  common: { hot: '#BDEB5E', onHot: '#15230A' },
  tones: {
    a: { body: '#10201A', ink: '#F1F6F2', onInk: '#10201A' },
    b: { body: '#BDEB5E', ink: '#15230A', onInk: '#BDEB5E' },
    c: { body: '#FBFCFA', ink: '#10201A', muted: '#4C5C54' },
    d: { body: '#B9C6BF', ink: '#10201A', muted: '#33423B' },
  },
  dark: {
    page: { ground: '#0B110E', ink: '#EAF2ED', pick: '#BDEB5E' },
    tones: {
      a: { body: '#E9F0EC', ink: '#10201A', onInk: '#E9F0EC' },
      c: { body: '#1C2722', ink: '#EAF2ED', muted: '#A9B8B0', onInk: '#1C2722' },
      d: { body: '#33433B', ink: '#EDF4F0', muted: '#BFCDC5' },
    },
  },
};
