import { tags } from '@tiles-kit/components';
import type { Tags, TagsOptions, TagsWords } from '@tiles-kit/components';
import { createGate } from '../gate';
import { createWidgetControl } from '../widget';

export interface TagsInput {
  value?: readonly string[] | undefined;
  defaultValue?: readonly string[] | undefined;
  onValueChange?: ((values: string[]) => void) | undefined;
  duplicates?: boolean | undefined;
  words?: Partial<TagsWords> | undefined;
  rebuild?: string | undefined;
  mutable?: boolean | undefined;
}

export interface TagsControl {
  readonly first: readonly string[];
  sync(el: HTMLElement | null | undefined): void;
  destroy(): void;
}

export function createTagsControl(read: () => TagsInput): TagsControl {
  const input = read();
  const first = [...(input.value ?? input.defaultValue ?? [])];
  const gate = createGate();
  let last: readonly string[] = first;

  const listen = (el: HTMLElement, signal: AbortSignal) =>
    el.addEventListener(
      'tk-tags',
      (event) => {
        const { value, onValueChange } = read();
        if (value === undefined) last = event.detail.values;
        else event.preventDefault();
        onValueChange?.([...event.detail.values]);
      },
      { signal },
    );

  const control = createWidgetControl<HTMLElement, TagsOptions, Tags>(() => {
    const { duplicates, words, rebuild, mutable } = read();
    return {
      options: { duplicates, words },
      rebuild,
      mutable,
      listen,
      create(el, options) {
        const made = tags(el, options);
        made.replace(read().value ?? last);
        return made;
      },
    };
  });

  return {
    first,
    sync(el) {
      control.sync(el);
      const { value } = read();
      if (!gate.isNew(el, JSON.stringify(value)) || value === undefined) return;
      last = [...value];
      control.widget?.replace(value);
    },
    destroy() {
      gate.reset();
      control.destroy();
    },
  };
}
