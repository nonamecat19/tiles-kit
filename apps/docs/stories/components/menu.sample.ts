import { mount } from '@tiles-kit/components';
import { icon, unique } from '../../src/showcase/markup.ts';

export const PEN = icon('M5 19l1-4L16 5l3 3L9 18ZM14 7l3 3');
export const LINK = icon('M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1');
export const TRASH = icon('M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13');
export const DOTS = icon('M5 12h.01M12 12h.01M19 12h.01');

export const menuHtml = (id: string, attributes = ''): string => `<div id="${id}" data-tk="menu"${attributes} popover>
  <div data-part="panel">
    <button type="button" data-part="item">${PEN}Rename<span data-part="end">F2</span></button>
    <button type="button" data-part="item">${LINK}Copy the link</button>
    <hr>
    <button type="button" data-part="item" data-danger>${TRASH}Delete</button>
  </div>
</div>`;

export const opener = (id: string, text = 'Wall', attributes = 'data-tone="b"'): string =>
  `<button type="button" data-tk="button" ${attributes} popovertarget="${id}">${text}</button>`;

export const sample = (): string => {
  const id = unique('sample-menu');
  return `${opener(id, DOTS, 'data-look="soft" data-icon aria-label="Wall actions"')}\n${menuHtml(id, ' data-tone="c"')}`;
};

export const start = (root: HTMLElement): (() => void) => {
  const page = mount(root);
  return () => page.destroy();
};
