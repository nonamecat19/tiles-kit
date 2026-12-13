import type { Preset } from '../types';

export const tickets: Preset = {
  name: 'tickets',
  label: 'Tickets',
  vars: {
    '--tk-nest': 'inset',
    '--tk-inset': '0px',
    '--tk-gap': '9px',
    '--tk-r': '14px',
    '--tk-corner': 'round',
    '--tk-stiff': '340',
    '--tk-damp': '.82',
    '--tk-stretch': '.1',
    '--tk-stagger': '20',
    '--tk-ring': '0px',
    '--tk-pad': '24px',
    '--tk-ground': '#DCE2E4',
    '--tk-ink0': '#1D2A44',
    '--tk-hot': '#EF5136',
    '--tk-onhot': '#2B0500',
    '--tk-pick': '#1D2A44',
    '--tk-num': '"Bitter",serif',
    '--tk-font': '"Bitter",Georgia,serif',
    '--tk-num-weight': '500',
    '--tk-num-space': '-.06em',
    '--tk-num-scale': '.94',
    '--tk-track-h': '36px',
    '--tk-track-r': '4px',
    '--tk-thumb-h': '20px',
    '--tk-button-r': '6px',
    '--tk-bar-r': '2px',
    '--tk-font-size': '16px',
    '--tk-font-weight': '500',
    '--tk-punch':
      'radial-gradient(circle at 0 50%,var(--tk-ground) 0 9px,transparent 9.5px),radial-gradient(circle at 100% 50%,var(--tk-ground) 0 9px,transparent 9.5px)',
    '--tk-wall-shadow': 'drop-shadow(0 2px 2px rgba(29,42,68,.2))',
    '--tk-move-wall-shadow': 'drop-shadow(0 2px 0 rgba(29,42,68,.16))',
  },
  tile: {
    '--tk-body': 'var(--tk-punch),var(--tk-paper)',
  },
  tones: {
    a: {
      '--tk-paper': '#23345A',
      '--tk-ink': '#F5F7FC',
      '--tk-on': '#23345A',
    },
    b: {
      '--tk-paper': '#F9B9C3',
      '--tk-ink': '#3A0D18',
      '--tk-on': '#FDE3E7',
    },
    c: {
      '--tk-paper': '#FCFCF9',
      '--tk-ink': '#1D2A44',
      '--tk-mu': '#4D5A74',
    },
    d: {
      '--tk-paper': '#B9DFCC',
      '--tk-ink': '#12301F',
      '--tk-mu': '#2A4C39',
    },
  },
  guest: {
    '--tk-body':
      'repeating-linear-gradient(90deg,var(--tk-ground) 0 6px,transparent 6px 12px) 0 0/100% 3px no-repeat,repeating-linear-gradient(0deg,var(--tk-ground) 0 6px,transparent 6px 12px) 0 0/3px 100% no-repeat,var(--tk-paper)',
  },
  dark: {
    vars: {
      '--tk-ground': '#10141C',
      '--tk-ink0': '#F5F7FC',
      '--tk-pick': '#F9B9C3',
    },
    tones: {
      a: {
        '--tk-paper': '#EDEFF4',
        '--tk-ink': '#1D2A44',
        '--tk-on': '#EDEFF4',
      },
      b: {
        '--tk-paper': '#E493A1',
        '--tk-ink': '#2B0610',
        '--tk-on': '#FBD9DF',
      },
      c: {
        '--tk-paper': '#242C3E',
        '--tk-ink': '#F5F7FC',
        '--tk-mu': '#B7C0D3',
      },
      d: {
        '--tk-paper': '#2C5743',
        '--tk-ink': '#F1FAF5',
        '--tk-mu': '#C5DDD0',
      },
    },
  },
};
