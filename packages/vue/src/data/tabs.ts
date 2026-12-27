import { defineComponent, h, mergeProps, shallowRef, useId } from 'vue';
import type { HTMLAttributes, PublicProps } from 'vue';
import { createTabsControl } from '@tiles-kit/binding';
import type { TabsInput } from '@tiles-kit/binding';
import type { Scale } from '@tiles-kit/components';
import { follow, useControl } from '../binding/control';
import { content, list } from '../binding/nodes';
import type { PartInstance, Slot } from '../binding/part';
import { event, flag, needed, text } from '../binding/props';

export interface TabItem<Id extends string = string> {
  id: Id;
  label?: string | number | undefined;
  content?: string | number | undefined;
  disabled?: boolean | undefined;
}

export interface TabsProps<Id extends string = string, T extends TabItem<Id> = TabItem<Id>> extends HTMLAttributes {
  items: readonly T[] & readonly TabItem<Id>[];
  label: string;
  selected?: NoInfer<Id> | undefined;
  'onUpdate:selected'?: ((id: Id) => void) | undefined;
  defaultSelected?: NoInfer<Id> | undefined;
  manual?: boolean | undefined;
  vertical?: boolean | undefined;
  look?: 'line' | undefined;
  scale?: Scale | undefined;
}

export type TabsSlots<Id extends string = string, T extends TabItem<Id> = TabItem<Id>> = {
  label?: Slot<{ item: T }>;
  panel?: Slot<{ item: T }>;
} & { [K in `panel-${Id}`]?: Slot<{ item: T }> };

export const Tabs = defineComponent({
  name: 'TkTabs',
  inheritAttrs: false,
  props: {
    items: needed<readonly TabItem[]>(Array),
    label: needed<string>(String),
    selected: text<string>(),
    defaultSelected: text<string>(),
    manual: flag,
    vertical: flag,
    look: text<'line'>(),
    scale: text<Scale>(),
  },
  emits: { 'update:selected': event<[id: string]>() },
  setup(props, { attrs, slots, emit }) {
    const node = shallowRef<HTMLDivElement | null>(null);
    const control = createTabsControl(useId(), (): TabsInput => ({
      items: props.items,
      selected: props.selected,
      defaultSelected: props.defaultSelected,
      manual: props.manual,
      vertical: props.vertical,
      onSelectedChange: (id) => emit('update:selected', id),
    }));
    useControl(control, node);
    const { first, panel } = control;

    return () => {
      const { items, vertical, look, scale } = props;
      follow(items);
      return h(
        'div',
        mergeProps(attrs, {
          'data-tk': 'tabs',
          'data-look': look,
          'data-scale': scale,
          'data-vertical': vertical ? '' : undefined,
          ref: node,
        }),
        [
          h(
            'div',
            { key: 0, 'data-part': 'list', 'aria-label': props.label },
            items.map((item) =>
              h(
                'button',
                {
                  key: item.id,
                  type: 'button',
                  'data-part': 'tab',
                  'aria-controls': panel(item.id),
                  disabled: item.disabled,
                },
                [...list(content(slots, 'label', item.label, { item }))],
              ),
            ),
          ),
          ...items.map((item) =>
            h('div', { key: item.id, 'data-part': 'panel', id: panel(item.id), hidden: item.id !== first }, [
              ...list(content(slots, slots[`panel-${item.id}`] ? `panel-${item.id}` : 'panel', item.content, { item })),
            ]),
          ),
        ],
      );
    };
  },
}) as unknown as new <Id extends string = string, T extends TabItem<Id> = TabItem<Id>>(
  props: TabsProps<Id, T> & PublicProps,
) => PartInstance<TabsProps<Id, T>, TabsSlots<Id, T>, {}>;
