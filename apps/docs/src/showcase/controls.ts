import { mount } from '@tiles-kit/components';
import type { Mounted, MountOptions } from '@tiles-kit/components';
import { live } from '../story/index.ts';
import { SEARCH, icon, unique } from './markup.ts';

const MINUS = icon('M5 12h14');
const PLUS = icon('M12 5v14M5 12h14');
const CROSS = icon('M6 6l12 12M18 6 6 18');

export const text = (description: string) => ({
  control: 'text' as const,
  description,
  table: { category: 'Content', type: { summary: 'string' } },
});

export const scaled = (scale: string) => (scale === 'm' ? '' : ` data-scale="${scale}"`);

export const fieldHtml = (label: string, name: string, control: string, hint = '', output = '') =>
  `<div data-tk="field">
  <label for="${name}">${label}</label>${output && `\n  ${output}`}
  ${control}${hint && `\n  <p data-part="hint">${hint}</p>`}
</div>`;

const side = (part: string, name: string, glyph: string) =>
  `<button type="button" data-tk="button" data-part="${part}" data-look="plain" data-icon aria-label="${name}">${glyph}</button>`;

export const stepperHtml = (id: string, attributes = '', scale = 'm') =>
  `<span data-tk="stepper" data-part="box"${scaled(scale)}>
    ${side('less', 'Decrease', MINUS)}
    <input data-tk="input" id="${id}" type="number"${scaled(scale)} ${attributes}>
    ${side('more', 'Increase', PLUS)}
  </span>`;

export const rangeHtml = (id: string, values: readonly [number, number], attributes = '', scale = 'm') =>
  `<div data-tk="range">
    <input data-tk="slider" id="${id}" type="range" aria-label="From" value="${values[0]}"${scaled(scale)} ${attributes}>
    <input data-tk="slider" type="range" aria-label="To" value="${values[1]}"${scaled(scale)} ${attributes}>
  </div>`;

export const tagsHtml = (id: string, attributes = '', scale = 'm') =>
  `<div data-tk="tags" data-part="box"${scaled(scale)}>
    <input data-tk="input" id="${id}" autocomplete="off"${scaled(scale)} ${attributes}>
  </div>`;

export const searchHtml = (id: string, attributes = '', scale = 'm') =>
  `<span data-tk="search" data-part="box"${scaled(scale)}>
    ${SEARCH}
    <input data-tk="input" id="${id}" type="search"${scaled(scale)} ${attributes}>
    ${side('clear', 'Clear', CROSS)}
  </span>`;

export const ratingHtml = (
  id: string,
  {
    value = 0,
    empty = false,
    attributes = '',
    scale = 'm',
  }: {
    value?: number;
    empty?: boolean;
    attributes?: string;
    scale?: string;
  } = {},
) => {
  const star = (step: number, name: string, part = '') =>
    `\n    <input type="radio" name="${id}" value="${step}" aria-label="${name}"${part}${step === value ? ' checked' : ''} ${attributes}>`;
  return `<div data-tk="rating" role="radiogroup" id="${id}"${scaled(scale)}>${empty ? star(0, 'No rating', ' data-part="none"') : ''}${[1, 2, 3, 4, 5].map((n) => star(n, `${n} of 5`)).join('')}
  </div>`;
};

export const ratedHtml = (value: number, scale = 'm') =>
  `<span data-tk="rating" role="img" aria-label="${value} of 5"${scaled(scale)} style="--tk-rating: ${value}">${'<span data-part="star"></span>'.repeat(5)}</span>`;

export const segmentsHtml = (
  legend: string,
  options: readonly string[],
  {
    selected = 0,
    scale = 'm',
    type = 'radio',
    hidden = false,
    wide = false,
    attributes = '',
  }: {
    selected?: number;
    scale?: string;
    type?: 'radio' | 'checkbox';
    hidden?: boolean;
    wide?: boolean;
    attributes?: string;
  } = {},
) => {
  const name = unique('segment');
  return `<fieldset data-tk="choices">
  <legend${hidden ? ' data-part="say"' : ''}>${legend}</legend>
  <div data-part="segments"${scaled(scale)}${wide ? ' data-wide' : ''}>
    ${options.map((one, i) => `<label data-tk="choice"><input type="${type}" data-tk="${type}" name="${name}" value="${one}"${i === selected ? ' checked' : ''} ${attributes}><span>${one}</span></label>`).join('\n    ')}
  </div>
</fieldset>`;
};

export const mounted = <A extends object>(markup: (args: A) => string, options?: MountOptions) =>
  live<A>((args) => {
    const element = document.createElement('div');
    element.className = 'demo-narrow';
    let page: Mounted | undefined;
    const paint = (now: A) => {
      page?.destroy();
      element.innerHTML = markup(now);
      page = mount(element, options);
    };
    paint(args);
    return {
      element,
      update: (changed, all) => void (Object.keys(changed).length && paint(all)),
      destroy: () => page?.destroy(),
    };
  });

export const source = <A>(markup: (args: A) => string) => ({
  docs: { source: { transform: (_: string, context: { args: A }) => markup(context.args), language: 'html' } },
});

export const startAll = (options?: MountOptions) => (root: HTMLElement) => {
  const page = mount(root, options);
  return () => page.destroy();
};
