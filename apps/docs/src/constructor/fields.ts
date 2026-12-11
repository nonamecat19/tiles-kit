import type { Token, WallToken } from '@tiles-kit/themes';

export interface SliderField {
  token: Token;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: '' | 'px';
}

export interface ChoiceField {
  token: WallToken;
  label: string;
  options: readonly (readonly [string, string])[];
}

const slider = (
  token: Token,
  label: string,
  min: number,
  max: number,
  step: number,
  unit: SliderField['unit'] = '',
): SliderField => ({ token, label, min, max, step, unit });

export const SHAPE_SLIDERS: readonly SliderField[] = [
  slider('--tk-gap', 'Gap', 0, 32, 1, 'px'),
  slider('--tk-r', 'Radius', 0, 60, 1, 'px'),
  slider('--tk-ring', 'Rim', 0, 8, 0.5, 'px'),
  slider('--tk-pad', 'Tile padding', 8, 40, 1, 'px'),
  slider('--tk-inset', 'Guest inset', 0, 28, 1, 'px'),
];

export const MOTION_SLIDERS: readonly SliderField[] = [
  slider('--tk-stiff', 'Stiffness', 40, 900, 10),
  slider('--tk-damp', 'Damping', 0.2, 1, 0.02),
  slider('--tk-stretch', 'Stretch', 0, 1, 0.05),
  slider('--tk-stagger', 'Stagger delay', 0, 80, 1),
  slider('--tk-quant', 'Motion step', 0, 24, 1, 'px'),
  slider('--tk-tilt', 'Tilt toward the pointer', 0, 12, 0.5),
];

export const TYPE_SLIDERS: readonly SliderField[] = [
  slider('--tk-font-size', 'Text size', 12, 22, 1, 'px'),
  slider('--tk-num-scale', 'Number scale', 0.5, 1.3, 0.02),
];

export const JOINT: SliderField = slider('--tk-joint', 'Seam radius', 0, 60, 1, 'px');

export const SHAPE_CHOICES: readonly ChoiceField[] = [
  {
    token: '--tk-corner',
    label: 'Corner',
    options: [
      ['round', 'Arc'],
      ['squircle', 'Squircle'],
      ['bevel', 'Bevel'],
    ],
  },
  {
    token: '--tk-nest',
    label: 'Nesting',
    options: [
      ['cut', 'Cut'],
      ['inset', 'Inset'],
      ['plain', 'Separate'],
    ],
  },
  {
    token: '--tk-seat',
    label: 'Guest corners',
    options: [
      ['concentric', 'Like the host'],
      ['round', 'Round'],
    ],
  },
];

export const TRAVEL: ChoiceField = {
  token: '--tk-travel',
  label: 'Travel',
  options: [
    ['glide', 'Glides'],
    ['lift', 'Shrinks'],
    ['fold', 'Folds'],
  ],
};
