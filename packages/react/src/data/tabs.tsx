import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { tabs } from '@tile-kit/components';
import type { Scale, Tabs as TabsWidget, TabsOptions } from '@tile-kit/components';
import { useLatest } from '../binding/ref';
import { useWidget } from '../binding/widget';

export interface TabItem<Id extends string = string> {
  id: Id;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean | undefined;
}

export interface TabsProps<Id extends string = string> extends Omit<ComponentProps<'div'>, 'children'> {
  items: readonly TabItem<Id>[];
  label: string;
  selected?: NoInfer<Id> | undefined;
  defaultSelected?: NoInfer<Id> | undefined;
  onSelectedChange?: ((id: Id) => void) | undefined;
  manual?: boolean | undefined;
  vertical?: boolean | undefined;
  look?: 'line' | undefined;
  scale?: Scale | undefined;
}

export function Tabs<Id extends string = string>({
  items,
  label,
  selected,
  defaultSelected,
  onSelectedChange,
  manual,
  vertical = false,
  look,
  scale,
  ref,
  ...rest
}: TabsProps<Id>): ReactElement {
  const uid = useId();
  const [first] = useState<string>(() => selected ?? defaultSelected ?? items.find((item) => !item.disabled)?.id ?? '');
  const last = useRef(first);
  const latest = useLatest({ selected, onSelectedChange });
  const panel = (id: string) => `${uid}-${id}`;
  const idOf = (name: string) => name.slice(uid.length + 1) as Id;
  const has = (id: string) => items.some((item) => item.id === id);

  const [attach, widget] = useWidget<HTMLDivElement, TabsOptions, TabsWidget>(
    (el, options) => {
      if (!items.length) return null;
      const made = tabs(el, options);
      const wanted = selected ?? last.current;
      if (has(wanted)) made.select(panel(wanted));
      last.current = idOf(made.selected);
      return made;
    },
    { manual },
    {
      ref,
      rebuild: JSON.stringify([vertical, items.map(({ id, disabled = false }) => [id, disabled])]),
      listen: (el, signal) =>
        el.addEventListener(
          'tk-change',
          (event) => {
            if (event.target !== el) return;
            const id = idOf(event.detail.id);
            if (latest.current.selected !== undefined) event.preventDefault();
            else last.current = id;
            latest.current.onSelectedChange?.(id);
          },
          { signal },
        ),
    },
  );

  useLayoutEffect(() => {
    if (selected === undefined || !has(selected)) return;
    last.current = selected;
    widget()?.select(panel(selected));
  }, [selected]);

  return (
    <div
      {...rest}
      data-tk="tabs"
      data-look={look}
      data-scale={scale}
      data-vertical={vertical ? '' : undefined}
      ref={attach}
    >
      <div data-part="list" aria-label={label}>
        {items.map((item) => (
          <button key={item.id} type="button" data-part="tab" aria-controls={panel(item.id)} disabled={item.disabled}>
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item) => (
        <div key={item.id} data-part="panel" id={panel(item.id)} hidden={item.id !== first}>
          {item.content}
        </div>
      ))}
    </div>
  );
}
