import { tabs } from '@tiles-kit/components';
import type { Tabs, TabsOptions } from '@tiles-kit/components';
import { createGate } from '../gate';
import { createWidgetControl } from '../widget';

export interface TabsInput<Id extends string = string> {
  items: readonly { readonly id: Id; readonly disabled?: boolean | undefined }[];
  selected?: Id | undefined;
  defaultSelected?: Id | undefined;
  onSelectedChange?: ((id: Id) => void) | undefined;
  manual?: boolean | undefined;
  vertical?: boolean | undefined;
}

export interface TabsControl {
  readonly first: string;
  panel(id: string): string;
  sync(el: HTMLElement | null | undefined): void;
  destroy(): void;
}

export function createTabsControl<Id extends string>(uid: string, read: () => TabsInput<Id>): TabsControl {
  const input = read();
  const first: string = input.selected ?? input.defaultSelected ?? input.items.find((item) => !item.disabled)?.id ?? '';
  const gate = createGate();
  let last = first;
  const panel = (id: string) => `${uid}-${id}`;
  const idOf = (name: string) => name.slice(uid.length + 1) as Id;
  const has = (id: string) => read().items.some((item) => item.id === id);

  const listen = (el: HTMLElement, signal: AbortSignal) =>
    el.addEventListener(
      'tk-change',
      (event) => {
        if (event.target !== el) return;
        const id = idOf(event.detail.id);
        const { selected, onSelectedChange } = read();
        if (selected !== undefined) event.preventDefault();
        else last = id;
        onSelectedChange?.(id);
      },
      { signal },
    );

  const control = createWidgetControl<HTMLElement, TabsOptions, Tabs>(() => {
    const { items, manual, vertical = false } = read();
    return {
      options: { manual },
      rebuild: JSON.stringify([vertical, items.map(({ id, disabled = false }) => [id, disabled])]),
      listen,
      create(el, options) {
        const { items: all, selected } = read();
        if (!all.length) return null;
        const made = tabs(el, options);
        const wanted = selected ?? last;
        if (has(wanted)) made.select(panel(wanted));
        last = idOf(made.selected);
        return made;
      },
    };
  });

  return {
    first,
    panel,
    sync(el) {
      control.sync(el);
      const { selected } = read();
      if (!gate.isNew(el, selected) || selected === undefined || !has(selected)) return;
      last = selected;
      control.widget?.select(panel(selected));
    },
    destroy() {
      gate.reset();
      control.destroy();
    },
  };
}
