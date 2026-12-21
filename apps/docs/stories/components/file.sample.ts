import { fieldHtml, startAll } from '../../src/showcase/controls.ts';
import { unique } from '../../src/showcase/markup.ts';

export const sample = (): string => {
  const name = unique('file');
  return fieldHtml('Photos', name, `<input type="file" data-tk="file" id="${name}" multiple>`);
};

export const start = startAll();
