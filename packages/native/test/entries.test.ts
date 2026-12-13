import { expect, test } from 'vitest';
import * as engine from '../src/index';
import * as worklet from '../src/worklet';

const WORKLET = [
  'advance',
  'createMotion',
  'dragTo',
  'drop',
  'frames',
  'hitTile',
  'jointRadius',
  'lead',
  'mark',
  'offset',
  'outline',
  'pickUp',
  'retarget',
  'seatRadius',
  'spring',
  'step',
  'tiltTo',
];
const ENGINE = [
  'BREAKS',
  'CHOICES',
  'CORNERS',
  'DEFAULTS',
  'adopt',
  'applyDrag',
  'cells',
  'columnsFor',
  'createModel',
  'layouts',
  'load',
  'nudge',
  'openTile',
  'pack',
  'plan',
  'reorder',
  'resize',
  'resolveSettings',
  'save',
  'select',
  'setEditing',
  'sizeFor',
];

test('the entries offer exactly their lists', () => {
  expect(Object.keys(worklet).sort()).toEqual(WORKLET);
  expect(Object.keys(engine).sort()).toEqual([...ENGINE, ...WORKLET].sort());
});

test('every worklet is the same function in both entries', () => {
  for (const [name, value] of Object.entries(worklet)) expect(engine[name as keyof typeof engine]).toBe(value);
});
