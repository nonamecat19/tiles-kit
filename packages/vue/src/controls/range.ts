import { defineComponent, h, mergeProps, useId } from 'vue';
import type { HTMLAttributes } from 'vue';
import { range, rangeView } from '@tiles-kit/components';
import type { Range as RangeWidget, RangeOptions, Scale } from '@tiles-kit/components';
import { elementOf, useDrawn, useTurn, useWidget } from '../binding/control';
import { roots } from '../binding/nodes';
import type { Control, Part, Props } from '../binding/part';
import { count, event, flag, given, text } from '../binding/props';
import { useField } from './around';

export type RangeValue = readonly [low: number, high: number];

const pair = {
  modelValue: given<RangeValue>(Array),
  defaultValue: given<RangeValue>(Array),
  min: count,
  max: count,
  step: given<number | 'any'>([Number, String]),
  gap: count,
  format: given<(value: number) => string>(Function),
  text: given<(low: number, high: number) => string>(Function),
  name: given<string | readonly [low: string, high: string]>([String, Array]),
  labels: given<readonly [low: string, high: string]>(Array),
  disabled: flag,
  scale: text<Scale>(),
};
const emits = { 'update:modelValue': event<[value: [low: number, high: number]]>() };

export type RangeProps = Props<typeof pair, HTMLAttributes, typeof emits>;

export const Range = defineComponent({
  name: 'TkRange',
  inheritAttrs: false,
  props: pair,
  emits,
  setup(props, { attrs, emit, expose }) {
    const own = useId();
    const { around, ids } = useField(attrs);
    const [turn, recheck] = useTurn();
    const first = [...(props.defaultValue ?? [props.min ?? 0, props.max ?? 100])] as unknown as RangeValue;
    const [node, control] = useWidget<HTMLDivElement, RangeOptions, RangeWidget>(
      (el, options) => range(el, options),
      () => ({ gap: props.gap, format: props.format, text: props.text }),
    );
    useDrawn(() => void control.widget?.refresh());
    expose(elementOf(node));
    const change = () => {
      const [low, high] = node.value!.querySelectorAll('input');
      emit('update:modelValue', [low!.valueAsNumber, high!.valueAsNumber]);
      recheck();
    };

    return () => {
      void turn.value;
      const { modelValue: value, min = 0, max = 100, step, format, name, labels = ['From', 'To'] } = props;
      const view = rangeView({ value: value ?? first, min, max, format, text: props.text });
      const { id: base = own, 'aria-describedby': described } = ids();
      const names = typeof name === 'string' ? [name, name] : name;
      return roots([
        around ? h('output', { 'data-part': 'value', for: `${base} ${base}-to` }, view.text) : null,
        h(
          'div',
          mergeProps(
            {
              role: 'group',
              'aria-label': around?.label,
              style: { '--_lo': Math.min(...view.shares), '--_hi': Math.max(...view.shares) },
            },
            attrs,
            { id: undefined, 'aria-describedby': described, 'data-tk': 'range', ref: node },
          ),
          ([0, 1] as const).map((i) =>
            h('input', {
              key: i,
              id: i ? `${base}-to` : base,
              type: 'range',
              'aria-label': labels[i],
              'aria-valuetext': format ? view.texts[i] : undefined,
              name: names?.[i],
              min,
              max,
              step,
              disabled: props.disabled,
              ...(value === undefined ? { '^value': first[i] } : { value: value[i] }),
              onInput: change,
              'data-tk': 'slider',
              'data-scale': props.scale,
              style: { '--_v': view.shares[i] },
            }),
          ),
        ),
      ]);
    };
  },
}) as unknown as Part<RangeProps, {}, Control<HTMLDivElement>>;
