import type { Preset } from '../types';

export const flaps: Preset = {
  name: 'flaps',
  label: 'Flaps',
  vars: {
    '--tk-nest': 'plain',
    '--tk-gap': '6px',
    '--tk-r': '9px',
    '--tk-corner': 'round',
    '--tk-stiff': '700',
    '--tk-damp': '1',
    '--tk-stretch': '0',
    '--tk-stagger': '46',
    '--tk-travel': 'fold',
    '--tk-ring': '1px',
    '--tk-ground': '#C5C9C8',
    '--tk-ink0': '#111314',
    '--tk-hot': '#FFCF2E',
    '--tk-onhot': '#1A1400',
    '--tk-pick': '#111314',
    '--tk-num': '"Fira Sans Condensed",sans-serif',
    '--tk-font': '"Fira Sans","Segoe UI",sans-serif',
    '--tk-num-weight': '500',
    '--tk-num-space': '-.03em',
    '--tk-track-r': '4px',
    '--tk-button-r': '5px',
    '--tk-bar-r': '2px',
    '--tk-font-size': '16px',
    '--tk-pin': 'var(--tk-ground)',
    '--tk-hinge':
      'radial-gradient(circle at 0 50%,var(--tk-pin) 0 5px,transparent 5.5px),radial-gradient(circle at 100% 50%,var(--tk-pin) 0 5px,transparent 5.5px),linear-gradient(transparent calc(50% - 1px),rgba(0,0,0,.75) calc(50% - 1px) calc(50% + 1px),transparent calc(50% + 1px))',
    '--tk-split':
      'var(--tk-hinge),linear-gradient(rgba(255,255,255,.07),rgba(0,0,0,.16) 50%,rgba(255,255,255,.08) 50%,rgba(255,255,255,0))',
  },
  tile: {
    '--tk-rim': 'linear-gradient(rgba(255,255,255,.3),rgba(0,0,0,.2))',
    '--tk-move-rim': 'none',
    '--tk-shadow': 'drop-shadow(0 2px 2px rgba(0,0,0,.35))',
    '--tk-move-shadow': 'drop-shadow(0 2px 0 rgba(0,0,0,.28))',
  },
  tones: {
    a: {
      '--tk-body': 'var(--tk-split),#1B1D1E',
      '--tk-move-body':
        'var(--tk-hinge),linear-gradient(179.9deg,rgba(255,255,255,.07),rgba(0,0,0,.16) 50%,rgba(255,255,255,.08) 50%,rgba(255,255,255,0)),#1B1D1E',
      '--tk-ink': '#F6F6F1',
      '--tk-on': '#1B1D1E',
    },
    b: {
      '--tk-ink': '#1A1400',
      '--tk-on': '#FFE48A',
      '--tk-body': 'linear-gradient(#FFD84F,#FAC71C)',
      '--tk-move-body': 'linear-gradient(179.9deg,#FFD84F,#FAC71C)',
    },
    c: {
      '--tk-body': 'linear-gradient(#F7F7F3,#E9EAE5)',
      '--tk-move-body': 'linear-gradient(179.9deg,#F7F7F3,#E9EAE5)',
      '--tk-ink': '#111314',
      '--tk-mu': '#4C5152',
      '--tk-on': '#fff',
      '--tk-hot': '#111314',
      '--tk-onhot': '#FFCF2E',
    },
    d: {
      '--tk-body': 'linear-gradient(#383C3E,#2D3032)',
      '--tk-move-body': 'linear-gradient(179.9deg,#383C3E,#2D3032)',
      '--tk-button-on': '#2D3032',
      '--tk-ink': '#F6F6F1',
      '--tk-mu': '#C6CACA',
    },
  },
  guestTones: {
    a: {
      '--tk-body': 'linear-gradient(#2A2D2E,#1B1D1E)',
      '--tk-move-body': 'linear-gradient(179.9deg,#2A2D2E,#1B1D1E)',
    },
  },
  dark: {
    vars: {
      '--tk-ground': '#000',
      '--tk-ink0': '#F6F6F1',
      '--tk-pick': '#FFCF2E',
    },
    tones: {
      c: {
        '--tk-ink': '#F6F6F1',
        '--tk-mu': '#C6CACA',
        '--tk-on': '#1B1D1E',
        '--tk-hot': '#FFCF2E',
        '--tk-onhot': '#1A1400',
        '--tk-body': 'linear-gradient(#232627,#191B1C)',
        '--tk-move-body': 'linear-gradient(179.9deg,#232627,#191B1C)',
      },
    },
  },
};
