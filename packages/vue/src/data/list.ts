import { defineComponent, h, mergeProps, shallowRef } from 'vue';
import type { ButtonHTMLAttributes, HTMLAttributes, Slots, VNode } from 'vue';
import type { Scale } from '@tiles-kit/components';
import { elementOf, handle } from '../binding/control';
import { box, content, element, roots } from '../binding/nodes';
import type { AnyTag, As, Control, Part, Props, Slot } from '../binding/part';
import { call, flag, given, tell, text, words } from '../binding/props';
import { Checkbox } from '../controls/toggles';
import type { CheckboxProps, ToggleApi } from '../controls/toggles';

const rows = { look: text<'plain' | 'cards'>(), scale: text<Scale>(), empty: words };

export type ListProps = Props<typeof rows, HTMLAttributes>;
export interface ListSlots {
  default?: Slot;
  empty?: Slot;
}

export const List = defineComponent({
  name: 'TkList',
  inheritAttrs: false,
  props: rows,
  setup(props, { attrs, slots, expose }) {
    const node = shallowRef<HTMLUListElement | null>(null);
    expose(elementOf(node));
    return () =>
      roots([
        h(
          'ul',
          mergeProps({ role: 'list' }, attrs, {
            'data-tk': 'list',
            'data-look': props.look,
            'data-scale': props.scale,
            ref: node,
          }),
          slots['default']?.(),
        ),
        box('p', { 'data-part': 'empty' }, content(slots, 'empty', props.empty)),
      ]);
  },
}) as unknown as Part<ListProps, ListSlots, Control<HTMLUListElement>>;

const body = (slots: Readonly<Slots>, note: string | number | undefined): VNode =>
  h('span', { 'data-part': 'body' }, [
    h('span', { 'data-part': 'name' }, slots['default']?.()),
    box('span', { 'data-part': 'note' }, content(slots, 'note', note)),
  ]);

const row = {
  as: given<As>([String, Object, Function]),
  href: text<string>(),
  onClick: call<[event: MouseEvent]>(),
  note: words,
  end: words,
  current: flag,
};

export type ListRowProps = Props<typeof row, ButtonHTMLAttributes & AnyTag>;
export interface ListRowSlots {
  default?: Slot;
  icon?: Slot;
  note?: Slot;
  end?: Slot;
}

export const ListRow = defineComponent({
  name: 'TkListRow',
  inheritAttrs: false,
  props: row,
  setup(props, { attrs, slots }) {
    const click = (event: MouseEvent) => tell(props.onClick, event);
    return () => {
      const { as = 'a', href, current } = props;
      const inside = [
        slots['icon']?.({}),
        body(slots, props.note),
        box('span', { 'data-part': 'end' }, content(slots, 'end', props.end)),
      ];
      const heard = props.onClick ? { onClick: click } : {};
      if (href !== undefined || attrs['to'] !== undefined) {
        const link = { ...(href === undefined ? {} : { href }), ...heard, 'data-part': 'row' };
        return h('li', [
          element(as, mergeProps({ 'aria-current': current ? 'page' : undefined }, attrs, link), inside),
        ]);
      }
      const now = { 'aria-current': current || undefined };
      if (props.onClick)
        return h('li', [
          h('button', mergeProps({ type: 'button', ...now }, attrs, { ...heard, 'data-part': 'row' }), inside),
        ]);
      return h('li', mergeProps(now, attrs, { 'data-part': 'row' }), inside);
    };
  },
}) as unknown as Part<ListRowProps, ListRowSlots>;

const task = { note: words, end: words };

export type ListTaskProps = Props<typeof task, Omit<CheckboxProps, 'hint'>>;
export interface ListTaskSlots {
  default?: Slot;
  note?: Slot;
  end?: Slot;
}

export const ListTask = defineComponent({
  name: 'TkListTask',
  inheritAttrs: false,
  props: task,
  setup(props, { attrs, slots, expose }) {
    const node = shallowRef<ToggleApi | null>(null);
    expose(handle<ToggleApi>(['element'], () => node.value));
    return () =>
      h('li', [
        h('label', { 'data-part': 'row' }, [
          h(Checkbox, mergeProps(attrs, { ref: node })),
          body(slots, props.note),
          box('span', { 'data-part': 'end' }, content(slots, 'end', props.end)),
        ]),
      ]);
  },
}) as unknown as Part<ListTaskProps, ListTaskSlots, ToggleApi>;
