import { defineComponent, h, mergeProps } from 'vue';
import type { HTMLAttributes } from 'vue';
import type { NotificationKind, Scale } from '@tiles-kit/components';
import { box, content, list } from '../binding/nodes';
import type { Part, Props, Slot } from '../binding/part';
import { text, words } from '../binding/props';

const stat = {
  caption: words,
  value: words,
  delta: words,
  trend: text<'up' | 'down'>(),
  kind: text<NotificationKind>(),
  trendLabel: text<string>(),
  scale: text<Scale>(),
};

export type StatProps = Props<typeof stat, HTMLAttributes>;
export interface StatSlots {
  caption?: Slot;
  value?: Slot;
  delta?: Slot;
  icon?: Slot;
}

export const Stat = defineComponent({
  name: 'TkStat',
  inheritAttrs: false,
  props: stat,
  setup(props, { attrs, slots }) {
    return () => {
      const { trend, kind, trendLabel = trend === 'down' ? 'Down' : 'Up' } = props;
      const delta = content(slots, 'delta', props.delta);
      return h('div', mergeProps(attrs, { 'data-tk': 'stat', 'data-scale': props.scale }), [
        h('span', { 'data-part': 'caption' }, [...list(content(slots, 'caption', props.caption))]),
        h('span', { 'data-part': 'value' }, [...list(content(slots, 'value', props.value))]),
        delta === undefined
          ? null
          : h('span', { 'data-part': 'delta', 'data-trend': trend, 'data-kind': kind }, [
              trend ? h('span', { 'data-part': 'word' }, `${trendLabel} `) : null,
              h('span', [...list(delta)]),
            ]),
        box('span', { 'data-part': 'icon' }, content(slots, 'icon')),
      ]);
    };
  },
}) as unknown as Part<StatProps, StatSlots>;
