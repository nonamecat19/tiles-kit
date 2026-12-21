import { unique } from '../../src/showcase/markup.ts';

export const QUESTIONS = [
  ['How long does it take?', 'Two days', 'Four tiles are laid in a day. The seams dry overnight.'],
  ['Can I move a tile later?', '', 'Yes. Turn editing on and drag it to a new place.'],
  ['Who sees my wall?', '', 'Only the people who have the link.'],
] as const;

export const details = (name: string, attributes = '', open = 0): string =>
  QUESTIONS.map(
    (
      [title, note, text],
      i,
    ) => `<details data-tk="disclosure"${attributes}${name && ` name="${name}"`}${i === open ? ' open' : ''}>
  <summary><span data-part="title">${title}</span>${note && `<span data-part="note">${note}</span>`}</summary>
  <div data-part="body">${text}</div>
</details>`,
  ).join('\n');

export const sample = (): string => `<div>${details(unique('sample-questions'))}</div>`;

export const start = (): (() => void) => () => {};
