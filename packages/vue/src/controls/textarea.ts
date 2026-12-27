import { defineComponent, h, mergeProps } from 'vue';
import type { TextareaHTMLAttributes } from 'vue';
import { textarea } from '@tiles-kit/components';
import type { Scale, Textarea as TextareaWidget, TextareaOptions, Tone } from '@tiles-kit/components';
import { elementOf, useDrawn, useWidget } from '../binding/control';
import { roots } from '../binding/nodes';
import type { Control, Part, Props } from '../binding/part';
import { count, event, given, text, words } from '../binding/props';
import { useField } from './around';
import { useText } from './model';
import type { TextModifiers } from './model';

const area = {
  modelValue: given<string | null>(String),
  modelModifiers: given<TextModifiers>(Object),
  defaultValue: words,
  tone: text<Tone>(),
  scale: text<Scale>(),
  max: count,
  count: given<boolean | ((used: number, max: number | null) => string)>([Boolean, Function]),
  rows: given<number | string>([Number, String]),
};
const emits = { 'update:modelValue': event<[value: any]>() };

export type TextareaProps = Props<typeof area, TextareaHTMLAttributes, typeof emits>;

export const Textarea = defineComponent({
  name: 'TkTextarea',
  inheritAttrs: false,
  props: area,
  emits,
  setup(props, { attrs, emit, expose }) {
    const { ids } = useField(attrs);
    const first = props.defaultValue === undefined ? undefined : String(props.defaultValue);
    const [node, control] = useWidget<HTMLTextAreaElement, TextareaOptions, TextareaWidget>(
      (el, options) => textarea(el, options),
      () => ({ max: props.max, text: typeof props.count === 'function' ? props.count : undefined }),
      () => ({ rebuild: String(Boolean(props.count)) }),
    );
    useDrawn(() => {
      const { modelValue } = props;
      if (modelValue !== undefined && node.value) node.value.defaultValue = String(modelValue ?? '');
      control.widget?.refresh();
    });
    const model = useText(node, () => ({
      value: props.modelValue,
      loose: attrs['value'],
      modifiers: props.modelModifiers,
      send: (el) => emit('update:modelValue', el.value),
    }));
    expose(elementOf(node));

    return () => {
      const { value: _, ...rest } = attrs;
      return roots([
        h(
          'textarea',
          mergeProps(model(), rest, {
            ...ids(),
            'data-tk': 'input',
            'data-tone': props.tone,
            'data-scale': props.scale,
            'data-rows': props.rows,
            rows: props.rows,
            ref: node,
          }),
          first,
        ),
        props.count ? h('p', { 'data-part': 'count' }) : null,
      ]);
    };
  },
}) as unknown as Part<TextareaProps, {}, Control<HTMLTextAreaElement>>;
