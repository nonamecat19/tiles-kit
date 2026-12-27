import { DOCUMENT, Directive, inject, input } from '@angular/core';
import { file } from '@tiles-kit/components';
import type { FileInput as FileWidget, FileOptions, Scale } from '@tiles-kit/components';
import { hostElement, useSync, useWidget } from '../binding/control';
import { FormLink, useForm } from '../binding/form';
import { FieldPart } from './context';

@Directive({
  selector: 'input[tkFileInput]',
  exportAs: 'tkFileInput',
  hostDirectives: [FormLink],
  host: {
    type: 'file',
    'data-tk': 'file',
    '[attr.id]': 'name()',
    '[attr.aria-describedby]': 'described()',
    '[attr.data-look]': 'look()',
    '[attr.data-scale]': 'scale()',
    '(change)': 'form.send(files())',
  },
})
export class FileInput extends FieldPart {
  readonly look = input<'drop'>();
  readonly scale = input<Scale>();
  readonly format = input<(file: File) => string>();

  protected readonly form = useForm<readonly File[]>();
  private readonly el = hostElement<HTMLInputElement>();

  constructor() {
    super();
    const view = inject(DOCUMENT).defaultView;
    const control = useWidget<HTMLInputElement, FileOptions, FileWidget>(() => ({
      create: (el, options) => file(el, options),
      options: { name: this.format() },
    }));
    useSync(() => {
      const written = this.form.written();
      if (!written || !view) return;
      this.el.disabled = this.form.disabled();
      const [now, next] = [this.files(), written.value ?? []];
      if (now.length === next.length && now.every((one, i) => one === next[i])) return;
      const data = new view.DataTransfer();
      for (const one of next) data.items.add(one);
      this.el.files = data.files;
      control.widget?.refresh();
    });
  }

  protected files(): File[] {
    return [...(this.el.files ?? [])];
  }
}
