import type { Preset } from '../types';

export const remote: Preset = {
  name: 'remote',
  label: 'Remote',
  vars: {
    '--tk-nest': 'inset',
    '--tk-inset': '14px',
    '--tk-seat': 'round',
    '--tk-gap': '10px',
    '--tk-r': '26px',
    '--tk-corner': 'round',
    '--tk-stiff': '420',
    '--tk-damp': '.9',
    '--tk-stretch': '.05',
    '--tk-stagger': '10',
    '--tk-ring': '1.2px',
    '--tk-pad': '24px',
    '--tk-ground': '#CFD1CC',
    '--tk-ink0': '#17181A',
    '--tk-hot': '#CF4A2C',
    '--tk-onhot': '#fff',
    '--tk-pick': '#17181A',
    '--tk-num': '"Golos Text",sans-serif',
    '--tk-font': '"Golos Text","Segoe UI",sans-serif',
    '--tk-num-weight': '400',
    '--tk-num-space': '-.075em',
    '--tk-num-scale': '.94',
    '--tk-track-h': '12px',
    '--tk-track-r': '6px',
    '--tk-thumb-w': '46px',
    '--tk-thumb-h': '46px',
    '--tk-thumb-r': '23px',
    '--tk-thumb': 'radial-gradient(circle at 36% 26%,#55585B,#26282A 58%,#17181A)',
    '--tk-thumb-shadow': '0 4px 6px rgba(0,0,0,.35)',
    '--tk-thumb-x': '0',
    '--tk-button-r': '22px',
    '--tk-bar-r': '20px',
    '--tk-track': '#B9BBB5',
    '--tk-font-size': '16px',
    '--tk-font-weight': '500',
    '--tk-range-h': '50px',
  },
  tile: {
    '--tk-rim': 'linear-gradient(rgba(255,255,255,.55),rgba(255,255,255,0) 40%,rgba(0,0,0,.12))',
    '--tk-move-rim': 'none',
    '--tk-shadow': 'drop-shadow(0 3px 4px rgba(24,26,24,.22))',
    '--tk-move-shadow': 'drop-shadow(0 3px 0 rgba(24,26,24,.16))',
    '--tk-press-shadow': 'drop-shadow(0 0 1px rgba(0,0,0,.7))',
  },
  tones: {
    a: {
      '--tk-body': '#222426',
      '--tk-ink': '#F3F3EF',
      '--tk-on': '#222426',
      '--tk-rim': 'linear-gradient(rgba(255,255,255,.25),rgba(255,255,255,0) 40%)',
    },
    b: {
      '--tk-body': '#E3AB33',
      '--tk-ink': '#241800',
      '--tk-on': '#F6DDA3',
    },
    c: {
      '--tk-body': '#F4F3EF',
      '--tk-ink': '#17181A',
      '--tk-mu': '#55585A',
    },
    d: {
      '--tk-body': '#DFE0DA',
      '--tk-ink': '#17181A',
      '--tk-mu': '#4B4E50',
    },
  },
  guest: {
    '--tk-rim': 'none',
    '--tk-shadow': 'drop-shadow(0 0 1px rgba(0,0,0,.65)) drop-shadow(0 4px 4px rgba(0,0,0,.3))',
    '--tk-move-shadow': 'drop-shadow(0 4px 0 rgba(0,0,0,.24))',
  },
  guestTones: {
    a: {
      '--tk-body': 'radial-gradient(120% 120% at 34% 20%,#5C6063,#292B2D 52%,#141516)',
    },
    b: {
      '--tk-body': 'radial-gradient(120% 120% at 34% 14%,#FFDE8E,#E8AE34 52%,#C68B14)',
    },
    c: {
      '--tk-body': 'radial-gradient(120% 120% at 34% 20%,#E9785B,#CC4A2D 52%,#A4341B)',
      '--tk-ink': '#fff',
    },
  },
  dark: {
    vars: {
      '--tk-ground': '#0C0D0D',
      '--tk-ink0': '#F3F3EF',
      '--tk-pick': '#E3AB33',
      '--tk-track': '#0C0D0D',
      '--tk-thumb': 'radial-gradient(circle at 36% 26%,#fff,#DEDDD7 58%,#B9B8B1)',
    },
    tile: {
      '--tk-rim': 'linear-gradient(rgba(255,255,255,.16),rgba(255,255,255,0) 40%)',
    },
    tones: {
      a: {
        '--tk-body': '#ECEBE6',
        '--tk-ink': '#17181A',
        '--tk-on': '#ECEBE6',
      },
      c: {
        '--tk-body': '#232527',
        '--tk-ink': '#F3F3EF',
        '--tk-mu': '#B6B8B6',
      },
      d: {
        '--tk-body': '#34373A',
        '--tk-ink': '#F3F3EF',
        '--tk-mu': '#CBCDCA',
      },
    },
    guest: {
      '--tk-rim': 'none',
    },
    guestTones: {
      a: {
        '--tk-body': 'radial-gradient(120% 120% at 34% 20%,#fff,#E4E3DD 52%,#BDBCB5)',
      },
      c: {
        '--tk-body': 'radial-gradient(120% 120% at 34% 20%,#E9785B,#CC4A2D 52%,#A4341B)',
        '--tk-ink': '#fff',
      },
    },
  },
};
