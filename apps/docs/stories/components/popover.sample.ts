import { mount } from '@tiles-kit/components';
import { button, choice, unique } from '../../src/showcase/markup.ts';
import { opener } from './menu.sample.ts';

export const popoverHtml = (
  id: string,
  attributes = '',
): string => `<div id="${id}" data-tk="popover"${attributes} popover>
  <div data-part="panel">
    <h2 data-part="title">Filters</h2>
    ${choice('checkbox', 'Kitchen', 'checked')}
    ${choice('checkbox', 'Hall')}
    ${button('Done', `popovertarget="${id}" popovertargetaction="hide"`)}
  </div>
</div>`;

export const sample = (): string => {
  const id = unique('sample-popover');
  return `${opener(id, 'Filter', 'data-look="line"')}\n${popoverHtml(id, ' data-tone="c"')}`;
};

export const start = (root: HTMLElement): (() => void) => {
  const page = mount(root);
  return () => page.destroy();
};
