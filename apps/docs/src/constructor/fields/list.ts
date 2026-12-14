import type { Token } from '../../reference/index.ts';

interface Scale {
  token: Token;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: '' | 'px';
}

export interface SliderField extends Scale {
  kind: 'slider';
}

export interface JointField extends Scale {
  kind: 'joint';
}

export interface ChoiceField {
  kind: 'choice';
  token: Token;
  label: string;
  options: readonly (readonly [string, string])[];
}

export type DesignField = SliderField | JointField | ChoiceField;

const slider = (
  token: Token,
  label: string,
  min: number,
  max: number,
  step: number,
  unit: Scale['unit'] = '',
): SliderField => ({ kind: 'slider', token, label, min, max, step, unit });

export const SHAPE_FIELDS: readonly DesignField[] = [
  slider('--tk-gap', 'Gap', 0, 32, 1, 'px'),
  slider('--tk-r', 'Radius', 0, 60, 1, 'px'),
  slider('--tk-ring', 'Rim', 0, 8, 0.5, 'px'),
  slider('--tk-pad', 'Tile padding', 8, 40, 1, 'px'),
  {
    kind: 'choice',
    token: '--tk-corner',
    label: 'Corner',
    options: [
      ['round', 'Arc'],
      ['squircle', 'Squircle'],
      ['bevel', 'Bevel'],
    ],
  },
  { kind: 'joint', token: '--tk-joint', label: 'Seam radius', min: 0, max: 60, step: 1, unit: 'px' },
  {
    kind: 'choice',
    token: '--tk-nest',
    label: 'Nesting',
    options: [
      ['cut', 'Cut'],
      ['inset', 'Inset'],
      ['plain', 'Separate'],
    ],
  },
  {
    kind: 'choice',
    token: '--tk-seat',
    label: 'Guest corners',
    options: [
      ['concentric', 'Like the host'],
      ['round', 'Round'],
    ],
  },
  slider('--tk-inset', 'Guest inset', 0, 28, 1, 'px'),
];

export const MOTION_FIELDS: readonly DesignField[] = [
  slider('--tk-stiff', 'Stiffness', 40, 900, 10),
  slider('--tk-damp', 'Damping', 0.2, 1, 0.02),
  slider('--tk-stretch', 'Stretch', 0, 1, 0.05),
  slider('--tk-stagger', 'Stagger delay', 0, 80, 1),
  slider('--tk-quant', 'Motion step', 0, 24, 1, 'px'),
  slider('--tk-tilt', 'Tilt toward the pointer', 0, 12, 0.5),
  {
    kind: 'choice',
    token: '--tk-travel',
    label: 'Travel',
    options: [
      ['glide', 'Glides'],
      ['lift', 'Shrinks'],
      ['fold', 'Folds'],
    ],
  },
];

export const TYPE_FIELDS: readonly DesignField[] = [
  slider('--tk-font-size', 'Text size', 12, 22, 1, 'px'),
  slider('--tk-num-scale', 'Number scale', 0.5, 1.3, 0.02),
];
