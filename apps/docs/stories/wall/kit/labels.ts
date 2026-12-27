import type { Labels } from '@tiles-kit/core';

export const CUSTOM_LABELS: Labels = {
  tile: 'card',
  hint: 'Press an arrow key to move this card. Press Shift with an arrow key to resize it.',
  moved: (name, position, total) => `${name} is now card ${position} of ${total}`,
  resized: (name, w, h) => `${name} is now ${w} wide and ${h} high`,
  opened: (name) => `${name} fills the wall`,
  closed: (name) => `${name} is back in place`,
};
