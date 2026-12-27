import { defineComponent, h, mergeProps } from 'vue';
import type { HTMLAttributes } from 'vue';
import { headerScale } from '@tiles-kit/binding';
import type { HeadingLevel } from '@tiles-kit/binding';
import type { Scale } from '@tiles-kit/components';
import { box, content, list } from '../binding/nodes';
import type { Part, Props, Slot } from '../binding/part';
import { flag, given, text, words } from '../binding/props';

export type { HeadingLevel };

const header = { title: words, note: words, level: given<HeadingLevel>(Number), scale: text<Scale>() };

export type HeaderProps = Props<typeof header, HTMLAttributes>;
export interface HeaderSlots {
  title?: Slot;
  note?: Slot;
  actions?: Slot;
}

export const Header = defineComponent({
  name: 'TkHeader',
  inheritAttrs: false,
  props: header,
  setup(props, { attrs, slots }) {
    return () => {
      const { level = 2, scale = headerScale(level) } = props;
      return h('div', mergeProps(attrs, { 'data-tk': 'header', 'data-scale': scale }), [
        h('div', { 'data-part': 'text' }, [
          box(`h${level}`, { 'data-part': 'title' }, content(slots, 'title', props.title)),
          box('p', { 'data-part': 'note' }, content(slots, 'note', props.note)),
        ]),
        box('div', { 'data-part': 'actions' }, content(slots, 'actions')),
      ]);
    };
  },
}) as unknown as Part<HeaderProps, HeaderSlots>;

const divider = { vertical: flag, label: words };

export type DividerProps = Omit<HTMLAttributes, 'label'> &
  ({ vertical?: boolean | undefined; label?: undefined } | { vertical?: undefined; label: string | number });
export interface DividerSlots {
  label?: Slot;
}

export const Divider = defineComponent({
  name: 'TkDivider',
  inheritAttrs: false,
  props: divider,
  setup(props, { attrs, slots }) {
    return () => {
      const label = content(slots, 'label', props.label);
      if (label !== undefined)
        return h('div', mergeProps(attrs, { 'data-tk': 'divider' }), [h('span', [...list(label)])]);
      return h(
        'hr',
        mergeProps(attrs, { 'data-tk': 'divider', 'aria-orientation': props.vertical ? 'vertical' : undefined }),
      );
    };
  },
}) as unknown as Part<DividerProps, DividerSlots>;
