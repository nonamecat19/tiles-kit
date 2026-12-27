import { defineComponent, h, mergeProps, useId } from 'vue';
import type { HTMLAttributes } from 'vue';
import { describedBy } from '@tiles-kit/binding';
import { tooltip } from '@tiles-kit/components';
import type { Tone, Tooltip as TooltipWidget, TooltipOptions } from '@tiles-kit/components';
import { useWidget } from '../binding/control';
import { content, dressFirst, list, roots, useStyle } from '../binding/nodes';
import type { Part, Props, Slot } from '../binding/part';
import { count, flag, text, words } from '../binding/props';

const tip = {
  text: words,
  label: flag,
  side: text<'top' | 'bottom' | 'start' | 'end'>(),
  tone: text<Tone>(),
  delay: count,
};

export type TooltipProps = Props<typeof tip, Omit<HTMLAttributes, 'id'>>;
export interface TooltipSlots {
  default?: Slot;
  text?: Slot;
}

export const Tooltip = defineComponent({
  name: 'TkTooltip',
  inheritAttrs: false,
  props: tip,
  setup(props, { attrs, slots }) {
    const id = useId();
    const styled = useStyle();
    const [node] = useWidget<HTMLSpanElement, TooltipOptions, TooltipWidget>(
      (el, options) => tooltip(el, options),
      () => ({ label: props.label ?? false, delay: props.delay }),
      () => ({ stale: ({ trigger }) => !trigger.isConnected }),
    );
    return () => {
      const name = props.label ? 'aria-labelledby' : 'aria-describedby';
      const { style, ...rest } = attrs;
      return roots([
        [
          ...dressFirst(slots['default']?.() ?? [], (trigger) => ({
            [name]: describedBy(trigger.props?.[name] as string | undefined, id),
          })),
        ],
        h(
          'span',
          mergeProps(rest, {
            id,
            'data-tk': 'tooltip',
            'data-side': props.side,
            'data-tone': props.tone,
            role: 'tooltip',
            popover: 'manual',
            ref: node,
            ...styled(style),
          }),
          [...list(content(slots, 'text', props.text))],
        ),
      ]);
    };
  },
}) as unknown as Part<TooltipProps, TooltipSlots>;
