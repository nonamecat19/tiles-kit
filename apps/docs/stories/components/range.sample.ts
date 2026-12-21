import { fieldHtml, rangeHtml, startAll } from '../../src/showcase/controls.ts';
import { unique } from '../../src/showcase/markup.ts';

export const sample = (): string => {
  const name = unique('range');
  return fieldHtml('Price', name, rangeHtml(name, [20, 70]), '', '<output data-part="value"></output>');
};

export const start = startAll();
