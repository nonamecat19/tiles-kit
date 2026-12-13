import type { Preset } from '../types';

export const pearl: Preset = {
  name: 'pearl',
  label: 'Pearl',
  vars: {
    '--tk-gap': '14px',
    '--tk-r': '38px',
    '--tk-corner': 'squircle',
    '--tk-stiff': '95',
    '--tk-damp': '.84',
    '--tk-stretch': '.8',
    '--tk-stagger': '26',
    '--tk-tilt': '3',
    '--tk-ring': '2px',
    '--tk-pad': '24px',
    '--tk-ground': '#E9E8EE',
    '--tk-ink0': '#1D1B2B',
    '--tk-ink': '#1D1B2B',
    '--tk-mu': '#46435A',
    '--tk-on': '#fff',
    '--tk-hot': '#1D1B2B',
    '--tk-onhot': '#fff',
    '--tk-pick': '#1D1B2B',
    '--tk-num': '"Unbounded",sans-serif',
    '--tk-font': '"Onest","Segoe UI",sans-serif',
    '--tk-num-weight': '300',
    '--tk-num-space': '-.07em',
    '--tk-num-scale': '.7',
    '--tk-track-h': '44px',
    '--tk-track-r': '22px',
    '--tk-thumb-w': '36px',
    '--tk-thumb-h': '36px',
    '--tk-thumb-r': '18px',
    '--tk-thumb': '#fff',
    '--tk-thumb-x': '-4px',
    '--tk-button-r': '20px',
    '--tk-bar-r': '16px',
    '--tk-font-size': '16px',
    '--tk-font-weight': '400',
    '--tk-turn': 'calc(var(--tk-mx,0)*70deg + var(--tk-my,0)*40deg)',
    '--tk-bar': 'rgba(29,27,43,.18)',
    '--tk-bar-hot': '#1D1B2B',
  },
  tile: {
    '--tk-rim': 'radial-gradient(320px circle at var(--tk-px,20%) var(--tk-py,0%),#fff,rgba(255,255,255,.35) 70%)',
    '--tk-shadow': 'drop-shadow(0 10px 14px rgba(70,60,110,.14))',
    '--tk-move-shadow': 'drop-shadow(0 6px 0 rgba(70,60,110,.08))',
  },
  tones: {
    a: {
      '--tk-body':
        'conic-gradient(from calc(210deg + var(--tk-turn)) at 78% 112%,#B9C8FF,#D9B8FF,#FFB9D6,#FFD6B0,#C4F3DA,#AEE6FF,#B9C8FF)',
      '--tk-move-body': 'linear-gradient(74deg,#DDB8FB,#FFB9D6 52%,#FFD3B6 88%,#E6E2C2)',
    },
    b: {
      '--tk-body': 'conic-gradient(from calc(30deg + var(--tk-turn)) at 110% 0,#FFD9B8,#FFBFCB,#E6C2FF,#FFD9B8)',
      '--tk-move-body': 'linear-gradient(155deg,#E6C2FF,#EFC1EC 45%,#FBC0D3)',
    },
    c: {
      '--tk-body':
        'conic-gradient(from calc(120deg + var(--tk-turn)) at 0 110%,#FFFFFF,#EEF6FF,#F8EDFF,#FFF5EC,#EDFFF7,#FFFFFF)',
      '--tk-move-body': 'linear-gradient(130deg,#FBF9F1,#EDFFF7 45%,#FCFFFE)',
    },
    d: {
      '--tk-body':
        'conic-gradient(from calc(300deg + var(--tk-turn)) at 100% 100%,#BDF0E2,#BFDFFF,#D8CCFF,#F9CDE9,#BDF0E2)',
      '--tk-move-body': 'linear-gradient(72deg,#CDE1E3,#BDF0E2 58%,#BEE3F6)',
    },
  },
  dark: {
    vars: {
      '--tk-ground': '#0E0D15',
      '--tk-ink0': '#F7F5FF',
      '--tk-ink': '#F7F5FF',
      '--tk-mu': '#D2CEE4',
      '--tk-on': '#17151F',
      '--tk-hot': '#F7F5FF',
      '--tk-onhot': '#17151F',
      '--tk-pick': '#F7F5FF',
      '--tk-thumb': '#17151F',
      '--tk-bar': 'rgba(255,255,255,.24)',
      '--tk-bar-hot': '#F7F5FF',
    },
    tile: {
      '--tk-rim':
        'radial-gradient(320px circle at var(--tk-px,20%) var(--tk-py,0%),rgba(255,255,255,.75),rgba(255,255,255,.1) 70%)',
      '--tk-shadow': 'drop-shadow(0 10px 14px rgba(0,0,0,.5))',
      '--tk-move-shadow': 'drop-shadow(0 6px 0 rgba(0,0,0,.35))',
    },
    tones: {
      a: {
        '--tk-body':
          'conic-gradient(from calc(210deg + var(--tk-turn)) at 78% 112%,#36407F,#5B3A86,#833B62,#7A4B32,#2C6B58,#28607F,#36407F)',
        '--tk-move-body': 'linear-gradient(74deg,#5A3A86,#833B62 52%,#7A4B32 88%,#45604A)',
      },
      b: {
        '--tk-body': 'conic-gradient(from calc(30deg + var(--tk-turn)) at 110% 0,#7A4B32,#833B58,#593E86,#7A4B32)',
        '--tk-move-body': 'linear-gradient(155deg,#593E86,#6B3D74 45%,#7B3C5E)',
      },
      c: {
        '--tk-body':
          'conic-gradient(from calc(120deg + var(--tk-turn)) at 0 110%,#24222F,#232C3C,#30263D,#332A2A,#22312F,#24222F)',
        '--tk-move-body': 'linear-gradient(130deg,#302B29,#22312F 45%,#23262F)',
      },
      d: {
        '--tk-body':
          'conic-gradient(from calc(300deg + var(--tk-turn)) at 100% 100%,#1F5E54,#264F7D,#443A7C,#6B3A5E,#1F5E54)',
        '--tk-move-body': 'linear-gradient(72deg,#3C5259,#1F5E54 58%,#24556E)',
      },
    },
  },
};
