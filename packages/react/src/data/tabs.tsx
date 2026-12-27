import { useId } from 'react';
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { createTabsControl } from '@tiles-kit/binding';
import type { TabsInput } from '@tiles-kit/binding';
import type { Scale } from '@tiles-kit/components';
import { useControl } from '../binding/control';
import { useLatest } from '../binding/ref';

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
  const latest = useLatest<TabsInput<Id>>({ items, selected, defaultSelected, onSelectedChange, manual, vertical });
  const [attach, { first, panel }] = useControl(ref, () => createTabsControl(uid, () => latest.current));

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
