import { onWeb } from '../web';

export interface Labels {
  tile: string;
  hint: string;
  earlier: string;
  later: string;
  wider: string;
  narrower: string;
  taller: string;
  shorter: string;
  moved: (name: string, position: number, total: number) => string;
  resized: (name: string, w: number, h: number) => string;
  opened: (name: string) => string;
  closed: (name: string) => string;
}

export const LABELS: Labels = {
  tile: 'tile',
  hint: onWeb
    ? 'Arrow keys move the tile. Shift with arrow keys resizes it.'
    : 'Hold and drag to move the tile, or use its actions.',
  earlier: 'Move back',
  later: 'Move forward',
  wider: 'Make wider',
  narrower: 'Make narrower',
  taller: 'Make taller',
  shorter: 'Make shorter',
  moved: (name, position, total) => `${name}: position ${position} of ${total}`,
  resized: (name, w, h) => `${name}: ${w} by ${h} cells`,
  opened: (name) => `${name}: expanded`,
  closed: (name) => `${name}: collapsed`,
};

export const STEPS = {
  earlier: [-1, 0, false],
  later: [1, 0, false],
  wider: [1, 0, true],
  narrower: [-1, 0, true],
  taller: [0, 1, true],
  shorter: [0, -1, true],
} as const satisfies Partial<Record<keyof Labels, readonly [dx: number, dy: number, grow: boolean]>>;

export type StepName = keyof typeof STEPS;
export const STEP_NAMES = Object.keys(STEPS) as StepName[];
