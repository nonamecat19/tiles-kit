import { defineComponent, h, mergeProps, useId } from 'vue';
import type { InputHTMLAttributes } from 'vue';
import { slider, sliderView } from '@tiles-kit/components';
import type { Scale, Slider as SliderWidget, SliderOptions } from '@tiles-kit/components';
import { elementOf, useDrawn, useTurn, useWidget } from '../binding/control';
import { roots } from '../binding/nodes';
import type { Control, Part, Props } from '../binding/part';
import { count, event, given, text } from '../binding/props';
import { useField } from './around';

const range = {
  modelValue: count,
  defaultValue: count,
  min: count,
  max: count,
  scale: text<Scale>(),
  format: given<(value: number) => string>(Function),
  marks: given<readonly { value: number; label?: string | undefined }[]>(Array),
};
const emits = { 'update:modelValue': event<[value: number]>() };

export type SliderProps = Props<typeof range, Omit<InputHTMLAttributes, 'type' | 'list' | 'value'>, typeof emits>;

export const Slider = defineComponent({
  name: 'TkSlider',
  inheritAttrs: false,
  props: range,
  emits,
  setup(props, { attrs, emit, expose }) {
    const own = useId();
    const { around, ids } = useField(attrs);
    const [turn, recheck] = useTurn();
    const { defaultValue: first } = props;
    const [node, control] = useWidget<HTMLInputElement, SliderOptions, SliderWidget>(
      (el, options) => slider(el, options),
      () => ({ format: props.format }),
    );
    useDrawn(() => void control.widget?.refresh());
    expose(elementOf(node));
    const change = () => {
      emit('update:modelValue', node.value!.valueAsNumber);
      recheck();
    };

    return () => {
      void turn.value;
      const { min = 0, max = 100, format, marks, modelValue: value } = props;
      const view = sliderView({ value: value ?? first ?? min + (max - min) / 2, min, max, format });
      const { id, ...described } = ids();
      const marked = marks ? `${id ?? own}-marks` : undefined;
      return roots([
        around ? h('output', { 'data-part': 'value', for: id }, view.text) : null,
        h(
          'input',
          mergeProps({ onInput: change, style: { '--_v': view.share } }, attrs, {
            id,
            ...described,
            type: 'range',
            min,
            max,
            ...(value === undefined ? { '^value': first } : { value }),
            list: marked,
            'data-tk': 'slider',
            'data-scale': props.scale,
            ref: node,
          }),
        ),
        marks
          ? h(
              'datalist',
              { id: marked },
              marks.map((mark) => h('option', { key: mark.value, value: mark.value }, mark.label)),
            )
          : null,
      ]);
    };
  },
}) as unknown as Part<SliderProps, {}, Control<HTMLInputElement>>;
