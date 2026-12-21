import { fieldHtml, tagsHtml, startAll } from '../../src/showcase/controls.ts';
import { unique } from '../../src/showcase/markup.ts';

export const sample = (): string => {
  const name = unique('tags');
  return fieldHtml('Skills', name, tagsHtml(name, 'value="React, CSS"'), 'Enter or a comma adds one');
};

export const start = startAll();
