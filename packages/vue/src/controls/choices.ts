import { defineComponent, h, mergeProps, provide, ref, useId } from 'vue';
import type { FieldsetHTMLAttributes } from 'vue';
import type { Scale } from '@tiles-kit/components';
import { box, content, list } from '../binding/nodes';
import type { Part, Props, Slot } from '../binding/part';
import { flag, text, words } from '../binding/props';
import { INVALID } from './toggles';

const choices = {
  legend: words,
  hideLegend: flag,
  look: text<'segments'>(),
  scale: text<Scale>(),
  wide: flag,
  hint: words,
  error: words,
  message: words,
};

export type ChoicesProps = Props<typeof choices, FieldsetHTMLAttributes>;
export interface ChoicesSlots {
  default?: Slot;
  legend?: Slot;
  hint?: Slot;
  error?: Slot;
}

export const Choices = defineComponent({
  name: 'TkChoices',
  inheritAttrs: false,
  props: choices,
  setup(props, { attrs, slots }) {
    const id = useId();
    const isInvalid = ref(false);
    provide(INVALID, isInvalid);

    return () => {
      const hint = content(slots, 'hint', props.hint);
      const error = content(slots, 'error', props.error);
      const said = error ?? content({}, '', props.message);
      isInvalid.value = error !== undefined;
      const described = [hint && `${id}-hint`, said && `${id}-error`].filter(Boolean).join(' ');
      const inside = slots['default']?.();
      return h(
        'fieldset',
        mergeProps({ 'aria-describedby': described || undefined }, attrs, { 'data-tk': 'choices' }),
        [
          h('legend', { 'data-part': props.hideLegend ? 'say' : undefined }, [
            ...list(content(slots, 'legend', props.legend)),
          ]),
          box('p', { 'data-part': 'hint', id: `${id}-hint` }, hint),
          props.look === 'segments'
            ? h(
                'div',
                { 'data-part': 'segments', 'data-scale': props.scale, 'data-wide': props.wide ? '' : undefined },
                inside,
              )
            : inside,
          box('p', { 'data-part': 'error', id: `${id}-error` }, said),
        ],
      );
    };
  },
}) as unknown as Part<ChoicesProps, ChoicesSlots>;
