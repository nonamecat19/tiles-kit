import { mount } from '@tiles-kit/components';
import { PLUS, SEARCH, unique } from '../../src/showcase/markup.ts';

export const sample = (): string => {
  const id = unique('sample-tooltip');
  return `<div style="display:flex;flex-wrap:wrap;gap:10px">
  <button type="button" data-tk="button" data-tone="a" data-icon aria-labelledby="${id}-add">${PLUS}</button>
  <span id="${id}-add" data-tk="tooltip" popover="manual">Add a tile</span>
  <button type="button" data-tk="button" data-look="soft" data-icon aria-labelledby="${id}-find">${SEARCH}</button>
  <span id="${id}-find" data-tk="tooltip" popover="manual">Find a tile</span>
  <button type="button" data-tk="button" data-look="soft" aria-describedby="${id}-share">Share</button>
  <span id="${id}-share" data-tk="tooltip" popover="manual">Copies a link to this wall</span>
</div>`;
};

export const start = (root: HTMLElement): (() => void) => {
  const page = mount(root);
  return () => page.destroy();
};
