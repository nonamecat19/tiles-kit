import { defineComponent, h, mergeProps } from 'vue';
import type { HTMLAttributes } from 'vue';
import { KIND_WORDS } from '@tiles-kit/binding';
import type { HeadingLevel } from '@tiles-kit/binding';
import type { NotificationKind, Tone } from '@tiles-kit/components';
import { box, content, list } from '../binding/nodes';
import type { Part, Props, Slot } from '../binding/part';
import { given, text, words } from '../binding/props';

const notice = { kind: text<NotificationKind>(), word: text<string>(), title: words, tone: text<Tone>() };

export type NoticeProps = Props<typeof notice, HTMLAttributes>;
export interface NoticeSlots {
  default?: Slot;
  title?: Slot;
  actions?: Slot;
}

export const Notice = defineComponent({
  name: 'TkNotice',
  inheritAttrs: false,
  props: notice,
  setup(props, { attrs, slots }) {
    return () => {
      const { kind = 'info', word = KIND_WORDS[kind] } = props;
      const said = () => h('span', { 'data-part': 'word' }, `${word}: `);
      const title = content(slots, 'title', props.title);
      const inside = content(slots, 'default');
      return h(
        'div',
        mergeProps({ role: kind === 'error' ? 'alert' : 'status' }, attrs, {
          'data-tk': 'notice',
          'data-kind': kind,
          'data-tone': props.tone,
        }),
        [
          h('span', { 'data-part': 'mark', 'aria-hidden': 'true' }),
          h('div', { 'data-part': 'content' }, [
            title === undefined ? null : h('p', { 'data-part': 'title' }, [said(), ...list(title)]),
            inside === undefined
              ? null
              : h('div', { 'data-part': 'text' }, [title === undefined ? said() : null, ...list(inside)]),
            box('div', { 'data-part': 'actions' }, content(slots, 'actions')),
          ]),
        ],
      );
    };
  },
}) as unknown as Part<NoticeProps, NoticeSlots>;

const empty = { title: words, level: given<HeadingLevel>(Number) };

export type EmptyProps = Props<typeof empty, HTMLAttributes>;
export interface EmptySlots {
  default?: Slot;
  title?: Slot;
  icon?: Slot;
  actions?: Slot;
}

export const Empty = defineComponent({
  name: 'TkEmpty',
  inheritAttrs: false,
  props: empty,
  setup(props, { attrs, slots }) {
    return () =>
      h('div', mergeProps(attrs, { 'data-tk': 'empty' }), [
        slots['icon']?.({}),
        box(props.level ? `h${props.level}` : 'p', { 'data-part': 'title' }, content(slots, 'title', props.title)),
        box('div', { 'data-part': 'text' }, content(slots, 'default')),
        box('div', { 'data-part': 'actions' }, content(slots, 'actions')),
      ]);
  },
}) as unknown as Part<EmptyProps, EmptySlots>;
