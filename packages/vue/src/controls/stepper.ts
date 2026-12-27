import { defineComponent, h, mergeProps, shallowRef } from 'vue';
import type { InputHTMLAttributes } from 'vue';
import { stepper } from '@tiles-kit/components';
import type { Scale } from '@tiles-kit/components';
import { elementOf, useWidget } from '../binding/control';
import type { Control, Part, Props } from '../binding/part';
import { count, event, given, text } from '../binding/props';
import { useField } from './around';
import { Button } from './button';
import { glyph } from './glyph';
import { useText } from './model';

const steps = {
  modelValue: given<number | null>(Number),
  defaultValue: count,
  scale: text<Scale>(),
  words: given<{ less?: string | undefined; more?: string | undefined }>(Object),
};
const emits = { 'update:modelValue': event<[value: number | null]>() };

export type StepperProps = Props<typeof steps, Omit<InputHTMLAttributes, 'type' | 'value'>, typeof emits>;

export const Stepper = defineComponent({
  name: 'TkStepper',
  inheritAttrs: false,
  props: steps,
  emits,
  setup(props, { attrs, emit, expose }) {
    const input = shallowRef<HTMLInputElement | null>(null);
    const { ids } = useField(attrs);
    const first = props.defaultValue === undefined ? undefined : String(props.defaultValue);
    const [node] = useWidget(
      (el: HTMLSpanElement, options: object) => stepper(el, options),
      () => ({}),
    );
    const model = useText(input, () => ({
      value: props.modelValue,
      first,
      send(el) {
        const next = (el as HTMLInputElement).valueAsNumber;
        emit('update:modelValue', Number.isNaN(next) ? null : next);
      },
    }));
    expose(elementOf(input));
    const button = (part: 'less' | 'more', label: string) =>
      h(Button, { 'data-part': part, look: 'plain', icon: true, tabindex: -1, 'aria-label': label }, () => glyph(part));

    return () => {
      const { class: className, style, ...rest } = attrs;
      return h(
        'span',
        mergeProps(
          { class: className, ...(style ? { style } : {}) },
          { 'data-tk': 'stepper', 'data-part': 'box', 'data-scale': props.scale, ref: node },
        ),
        [
          button('less', props.words?.less ?? 'Decrease'),
          h(
            'input',
            mergeProps(model(), rest, {
              ...ids(),
              type: 'number',
              'data-tk': 'input',
              'data-scale': props.scale,
              ref: input,
            }),
          ),
          button('more', props.words?.more ?? 'Increase'),
        ],
      );
    };
  },
}) as unknown as Part<StepperProps, {}, Control<HTMLInputElement>>;
