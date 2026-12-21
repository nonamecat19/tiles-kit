import { fieldHtml, ratedHtml, ratingHtml, startAll } from '../../src/showcase/controls.ts';
import { unique } from '../../src/showcase/markup.ts';

export const sample = (): string => {
  const name = unique('rating');
  return `${fieldHtml('Taste', name, ratingHtml(name, { value: 3 }))}${ratedHtml(4.5)}`;
};

export const start = startAll();
