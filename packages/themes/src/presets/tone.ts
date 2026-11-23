import type { Preset } from '../types';

export const tone: Preset = {
  name: 'tone',
  label: 'Tone',
  vars: {
    '--tk-hue': '202.4',
    '--tk-hue-live': 'calc(var(--tk-hue) + var(--tk-mx,0)*14)',
    '--tk-nest': 'plain',
    '--tk-gap': '3px',
    '--tk-r': '36px',
    '--tk-corner': 'round',
    '--tk-joint': 'gap',
    '--tk-stiff': '260',
    '--tk-damp': '1',
    '--tk-stretch': '.2',
    '--tk-stagger': '18',
    '--tk-pad': '24px',
    '--tk-ground': 'oklch(.985 .006 var(--tk-hue-live))',
    '--tk-ink0': 'oklch(.24 .06 var(--tk-hue-live))',
    '--tk-hot': 'oklch(.62 .19 calc(var(--tk-hue-live) + 150))',
    '--tk-onhot': 'oklch(.18 .05 calc(var(--tk-hue-live) + 150))',
    '--tk-pick': 'var(--tk-ink0)',
    '--tk-num': '"Manrope",sans-serif',
    '--tk-font': '"Manrope","Segoe UI",sans-serif',
    '--tk-num-weight': '500',
    '--tk-num-space': '-.085em',
    '--tk-num-scale': '.9',
    '--tk-track-h': '14px',
    '--tk-track-r': '7px',
    '--tk-thumb-w': '36px',
    '--tk-thumb-h': '36px',
    '--tk-thumb-r': '18px',
    '--tk-thumb': 'var(--tk-ink0)',
    '--tk-thumb-x': '0',
    '--tk-button-r': '8px',
    '--tk-bar-r': '3px',
    '--tk-track': 'oklch(.8 .06 var(--tk-hue-live))',
    '--tk-font-size': '16px',
    '--tk-font-weight': '500',
    '--tk-range-h': '44px',
  },
  tones: {
    a: {
      '--tk-body': 'oklch(.36 .1 var(--tk-hue-live))',
      '--tk-ink': 'oklch(.97 .02 var(--tk-hue-live))',
      '--tk-on': 'oklch(.36 .1 var(--tk-hue-live))',
    },
    b: {
      '--tk-body': 'oklch(.74 .135 var(--tk-hue-live))',
      '--tk-ink': 'oklch(.2 .06 var(--tk-hue-live))',
      '--tk-on': 'oklch(.95 .04 var(--tk-hue-live))',
    },
    c: {
      '--tk-body': 'oklch(.945 .03 var(--tk-hue-live))',
      '--tk-ink': 'oklch(.24 .06 var(--tk-hue-live))',
      '--tk-mu': 'oklch(.43 .06 var(--tk-hue-live))',
      '--tk-body-alt': 'oklch(.915 .045 var(--tk-hue-live))',
    },
    d: {
      '--tk-body': 'oklch(.86 .07 var(--tk-hue-live))',
      '--tk-ink': 'oklch(.24 .07 var(--tk-hue-live))',
      '--tk-mu': 'oklch(.36 .07 var(--tk-hue-live))',
    },
  },
  guestTones: {
    a: {
      '--tk-body': 'oklch(.46 .115 var(--tk-hue-live))',
    },
  },
  dark: {
    vars: {
      '--tk-ground': 'oklch(.13 .02 var(--tk-hue-live))',
      '--tk-ink0': 'oklch(.96 .02 var(--tk-hue-live))',
      '--tk-track': 'oklch(.4 .06 var(--tk-hue-live))',
      '--tk-hot': 'oklch(.72 .16 calc(var(--tk-hue-live) + 150))',
    },
    tones: {
      a: {
        '--tk-body': 'oklch(.9 .06 var(--tk-hue-live))',
        '--tk-ink': 'oklch(.22 .06 var(--tk-hue-live))',
        '--tk-on': 'oklch(.95 .03 var(--tk-hue-live))',
      },
      b: {
        '--tk-body': 'oklch(.68 .135 var(--tk-hue-live))',
        '--tk-ink': 'oklch(.16 .05 var(--tk-hue-live))',
        '--tk-on': 'oklch(.9 .06 var(--tk-hue-live))',
      },
      c: {
        '--tk-body': 'oklch(.25 .05 var(--tk-hue-live))',
        '--tk-ink': 'oklch(.96 .02 var(--tk-hue-live))',
        '--tk-mu': 'oklch(.8 .05 var(--tk-hue-live))',
        '--tk-body-alt': 'oklch(.29 .06 var(--tk-hue-live))',
      },
      d: {
        '--tk-body': 'oklch(.36 .08 var(--tk-hue-live))',
        '--tk-ink': 'oklch(.96 .02 var(--tk-hue-live))',
        '--tk-mu': 'oklch(.86 .05 var(--tk-hue-live))',
      },
    },
    guestTones: {
      a: {
        '--tk-body': 'oklch(.82 .09 var(--tk-hue-live))',
      },
    },
  },
};
