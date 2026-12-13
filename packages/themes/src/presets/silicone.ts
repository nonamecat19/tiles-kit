import type { Preset } from '../types';

export const silicone: Preset = {
  name: 'silicone',
  label: 'Silicone',
  vars: {
    '--tk-nest': 'inset',
    '--tk-inset': '14px',
    '--tk-gap': '12px',
    '--tk-r': '42px',
    '--tk-corner': 'squircle',
    '--tk-stiff': '190',
    '--tk-damp': '.48',
    '--tk-stretch': '.9',
    '--tk-stagger': '14',
    '--tk-ring': '5px',
    '--tk-pad': '26px',
    '--tk-ground': '#D8DED6',
    '--tk-ink0': '#1B2318',
    '--tk-hot': '#F0C64B',
    '--tk-onhot': '#2A2000',
    '--tk-pick': '#1B2318',
    '--tk-num': '"Rubik",sans-serif',
    '--tk-font': '"Rubik","Segoe UI",sans-serif',
    '--tk-num-weight': '400',
    '--tk-num-space': '-.065em',
    '--tk-track-r': '26px',
    '--tk-button-r': '22px',
    '--tk-bar-r': '22px',
    '--tk-font-size': '16px',
    '--tk-font-weight': '400',
  },
  tile: {
    '--tk-rim': 'linear-gradient(170deg,rgba(255,255,255,.34),rgba(255,255,255,.04) 45%,rgba(0,0,0,.09))',
    '--tk-shadow': 'drop-shadow(0 7px 8px rgba(40,56,36,.2))',
    '--tk-move-shadow': 'drop-shadow(0 6px 0 rgba(40,56,36,.12))',
  },
  tones: {
    a: {
      '--tk-body': 'radial-gradient(130% 130% at 30% 0,#55634B,#414D39)',
      '--tk-ink': '#F6F8F1',
      '--tk-on': '#414D39',
    },
    b: {
      '--tk-body': 'radial-gradient(130% 130% at 30% 0,#F9DB7C,#EFC450)',
      '--tk-ink': '#2A2000',
      '--tk-on': '#FBE9B0',
    },
    c: {
      '--tk-body': 'radial-gradient(130% 130% at 30% 0,#F8FAF5,#EAEEE5)',
      '--tk-ink': '#1B2318',
      '--tk-mu': '#52604B',
      '--tk-on': '#fff',
    },
    d: {
      '--tk-body': 'radial-gradient(130% 130% at 30% 0,#C6D3BA,#B0C0A2)',
      '--tk-ink': '#1B2318',
      '--tk-mu': '#33422B',
    },
  },
  guest: {
    '--tk-shadow': 'drop-shadow(0 0 1.5px rgba(0,0,0,.5)) drop-shadow(0 3px 3px rgba(0,0,0,.22))',
    '--tk-move-shadow': 'drop-shadow(0 3px 0 rgba(0,0,0,.18))',
  },
  dark: {
    vars: {
      '--tk-ground': '#10140E',
      '--tk-ink0': '#F1F5EC',
      '--tk-pick': '#F0C64B',
    },
    tile: {
      '--tk-rim': 'linear-gradient(170deg,rgba(255,255,255,.16),rgba(255,255,255,.02) 45%,rgba(0,0,0,.2))',
    },
    tones: {
      a: {
        '--tk-body': 'radial-gradient(130% 130% at 30% 0,#E9F0DF,#D2DDC6)',
        '--tk-ink': '#1B2318',
        '--tk-on': '#E9F0DF',
      },
      c: {
        '--tk-body': 'radial-gradient(130% 130% at 30% 0,#2C3427,#21281D)',
        '--tk-ink': '#F1F5EC',
        '--tk-mu': '#B3C0A9',
        '--tk-on': '#21281D',
      },
      d: {
        '--tk-body': 'radial-gradient(130% 130% at 30% 0,#4B5941,#3A4632)',
        '--tk-ink': '#F1F5EC',
        '--tk-mu': '#CEDAC4',
      },
    },
  },
};
