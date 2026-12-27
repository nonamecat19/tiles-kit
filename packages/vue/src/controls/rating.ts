import { defineComponent, h, mergeProps, shallowRef, useId } from 'vue';
import type { HTMLAttributes } from 'vue';
import { ratingWords } from '@tiles-kit/binding';
import type { Scale } from '@tiles-kit/components';
import { useDrawn, useTurn } from '../binding/control';
import type { Part, Props } from '../binding/part';
import { count, event, flag, given, text } from '../binding/props';
import { useField } from './around';

const rating = {
  modelValue: count,
  defaultValue: count,
  max: count,
  name: text<string>(),
  empty: text<string>(),
  words: given<(value: number, max: number) => string>(Function),
  readOnly: flag,
  required: flag,
  disabled: flag,
  scale: text<Scale>(),
};
const emits = { 'update:modelValue': event<[value: number]>() };

export type RatingProps = Props<typeof rating, HTMLAttributes, typeof emits>;

export const Rating = defineComponent({
  name: 'TkRating',
  inheritAttrs: false,
  props: rating,
  emits,
  setup(props, { attrs, emit }) {
    const own = useId();
    const node = shallowRef<HTMLDivElement | null>(null);
    const { around, ids } = useField(attrs);
    const [turn, recheck] = useTurn();
    const first = props.defaultValue ?? 0;
    useDrawn(() => {
      if (props.modelValue === undefined || props.readOnly) return;
      for (const star of node.value?.querySelectorAll('input') ?? []) {
        const isOn = Number(star.value) === props.modelValue;
        if (star.checked !== isOn) star.checked = isOn;
      }
    });

    const star = (step: number, label: string) =>
      h('input', {
        key: step,
        type: 'radio',
        'data-part': step ? undefined : 'none',
        name: props.name ?? own,
        '^value': step,
        'aria-label': label,
        required: props.required,
        disabled: props.disabled,
        '^checked': step === (props.modelValue ?? first) ? '' : undefined,
        onChange() {
          emit('update:modelValue', step);
          recheck();
        },
      });

    return () => {
      void turn.value;
      const { modelValue: value, max = 5, words = ratingWords, empty } = props;
      const steps = Array.from({ length: max }, (_, i) => i + 1);
      const marks = { ...ids(), 'data-tk': 'rating', 'data-scale': props.scale, ref: node };
      if (props.readOnly) {
        const now = value ?? first;
        return h(
          'div',
          mergeProps({ 'aria-label': words(now, max), style: { '--tk-rating': now } }, attrs, {
            ...marks,
            role: 'img',
          }),
          steps.map((step) => h('span', { key: step, 'data-part': 'star' })),
        );
      }
      return h('div', mergeProps({ 'aria-label': around?.label }, attrs, { ...marks, role: 'radiogroup' }), [
        ...(empty === undefined ? [] : [star(0, empty)]),
        ...steps.map((step) => star(step, words(step, max))),
      ]);
    };
  },
}) as unknown as Part<RatingProps>;
