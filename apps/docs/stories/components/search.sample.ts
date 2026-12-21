import { fieldHtml, searchHtml, startAll } from '../../src/showcase/controls.ts';
import { unique } from '../../src/showcase/markup.ts';

export const sample = (): string => {
  const name = unique('search');
  return fieldHtml('Find a room', name, searchHtml(name, 'value="Kitchen"'));
};

export const start = startAll();
