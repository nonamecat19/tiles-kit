import { widget } from '../shared/widget';
import type { Widget } from '../shared/widget';

export interface FileOptions {
  name?: ((file: File) => string) | undefined;
}

export interface FileInput extends Widget<HTMLInputElement, FileOptions> {
  refresh(): this;
}

const SPEC = {
  name: 'file',
  expected: '<input type="file">',
  accepts: (el: Element) => el.localName === 'input' && (el as HTMLInputElement).type === 'file',
};

export function file(target: HTMLInputElement | string, options?: FileOptions): FileInput {
  return widget<HTMLInputElement, FileOptions, FileInput>(SPEC, target, options, (life) => {
    const { el, id, signal, attr, on } = life;
    const doc = el.ownerDocument;
    const list = doc.createElement('ul');
    list.setAttribute('data-part', 'files');
    list.setAttribute('role', 'list');
    list.id = `${id}-files`;
    list.hidden = true;
    el.after(list);
    life.undo(() => list.remove());

    const update = () => {
      if (signal.aborted) return;
      const { name = (one: File) => one.name } = life.options;
      const files = [...(el.files ?? [])];
      const isShown = files.length > 1 || (files.length === 1 && life.options.name !== undefined);
      list.replaceChildren(
        ...files.map((one) => {
          const item = doc.createElement('li');
          item.textContent = name(one);
          return item;
        }),
      );
      list.hidden = !isShown;
      life[isShown ? 'refer' : 'unrefer'](el, 'aria-describedby', list.id);
    };
    const over = (isOver: boolean) => attr(el, 'data-over', isOver ? '' : null);

    on(el, 'change', update);
    on(el, 'dragenter', () => over(!el.matches(':disabled')));
    for (const type of ['dragleave', 'drop'] as const) on(el, type, () => over(false));
    on(doc, 'reset', (e) => {
      if (e.target === el.form) setTimeout(update);
    });
    update();

    return {
      own: {
        refresh() {
          update();
          return this as FileInput;
        },
      },
      apply: update,
    };
  });
}
