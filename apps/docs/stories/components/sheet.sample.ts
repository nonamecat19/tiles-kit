import { mount } from '@tiles-kit/components';
import { NAME_FIELD, icon, openButton, unique } from '../../src/showcase/markup.ts';

const CLOSE = icon('M6 6l12 12M18 6 6 18');

export const sheetHtml = (id: string, attributes: string): string => `<dialog id="${id}" data-tk="dialog" ${attributes}>
  <form method="dialog" data-part="panel">
    <div data-part="head">
      <h2 data-part="title">Room settings</h2>
      <button type="button" data-part="close" data-tk="button" data-look="plain" data-scale="s" data-icon aria-label="Close" commandfor="${id}" command="close">${CLOSE}</button>
    </div>
    ${NAME_FIELD}
    <div data-part="actions">
      <button data-tk="button" value="save">Save</button>
    </div>
  </form>
</dialog>`;

export const sample = (): string => {
  const id = unique('sample-sheet');
  return `${openButton(id, 'Room settings', 'data-look="line"')}\n${sheetHtml(id, 'data-side="end" data-tone="c"')}`;
};

export const start = (root: HTMLElement): (() => void) => {
  const page = mount(root);
  return () => page.destroy();
};
