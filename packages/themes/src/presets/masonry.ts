import type { Preset } from '../types';

export const masonry: Preset = {
  name: 'masonry',
  label: 'Masonry',
  vars: {
    '--tk-gap': '12px',
    '--tk-r': '34px',
    '--tk-corner': 'squircle',
    '--tk-stiff': '170',
    '--tk-damp': '.76',
    '--tk-stretch': '.9',
    '--tk-stagger': '14',
    '--tk-ground': '#D5DCD8',
    '--tk-ink0': '#10201A',
    '--tk-hot': '#BDEB5E',
    '--tk-onhot': '#15230A',
    '--tk-pick': '#10201A',
  },
  tones: {
    a: {
      '--tk-body': '#10201A',
      '--tk-ink': '#F1F6F2',
      '--tk-on': '#10201A',
    },
    b: {
      '--tk-body': '#BDEB5E',
      '--tk-ink': '#15230A',
      '--tk-on': '#BDEB5E',
    },
    c: {
      '--tk-body': '#FBFCFA',
      '--tk-ink': '#10201A',
      '--tk-mu': '#4C5C54',
    },
    d: {
      '--tk-body': '#B9C6BF',
      '--tk-ink': '#10201A',
      '--tk-mu': '#33423B',
    },
  },
  dark: {
    vars: {
      '--tk-ground': '#0B110E',
      '--tk-ink0': '#EAF2ED',
      '--tk-pick': '#BDEB5E',
    },
    tones: {
      a: {
        '--tk-body': '#E9F0EC',
        '--tk-ink': '#10201A',
        '--tk-on': '#E9F0EC',
      },
      c: {
        '--tk-body': '#1C2722',
        '--tk-ink': '#EAF2ED',
        '--tk-mu': '#A9B8B0',
        '--tk-on': '#1C2722',
      },
      d: {
        '--tk-body': '#33433B',
        '--tk-ink': '#EDF4F0',
        '--tk-mu': '#BFCDC5',
      },
    },
  },
};
