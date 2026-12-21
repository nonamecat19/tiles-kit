import { fieldHtml, stepperHtml, startAll } from '../../src/showcase/controls.ts';
import { unique } from '../../src/showcase/markup.ts';

export const sample = (): string => {
  const name = unique('stepper');
  return fieldHtml('Guests', name, stepperHtml(name, 'min="1" max="12" value="2"'));
};

export const start = startAll();
