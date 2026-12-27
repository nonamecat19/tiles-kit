import { defineComponent, h, mergeProps, shallowRef } from 'vue';
import type { InputHTMLAttributes } from 'vue';
import type { Scale, Tone } from '@tiles-kit/components';
import { elementOf } from '../binding/control';
import { content, list } from '../binding/nodes';
import type { Control, Part, Props, Slot } from '../binding/part';
import { event, given, text, words } from '../binding/props';
import { useField } from './around';
import { Button } from './button';
import { useText } from './model';
import type { TextModifiers } from './model';

const input = {
  modelValue: given<string | number | null>([String, Number]),
  modelModifiers: given<TextModifiers>(Object),
  defaultValue: words,
  tone: text<Tone>(),
  scale: text<Scale>(),
  before: words,
  after: words,
  reveal: words,
};
const emits = { 'update:modelValue': event<[value: any]>() };

export type InputProps = Props<typeof input, InputHTMLAttributes, typeof emits>;
export interface InputSlots {
  before?: Slot;
  after?: Slot;
  reveal?: Slot;
}

export const Input = defineComponent({
  name: 'TkInput',
  inheritAttrs: false,
  props: input,
  emits,
  setup(props, { attrs, slots, emit, expose }) {
    const node = shallowRef<HTMLInputElement | null>(null);
    const { ids } = useField(attrs);
    const first = props.defaultValue === undefined ? undefined : String(props.defaultValue);
    const model = useText(node, () => ({
      value: props.modelValue,
      loose: attrs['value'],
      first,
      modifiers: props.modelModifiers,
      send: (el) => emit('update:modelValue', el.value),
    }));
    expose(elementOf(node));

    return () => {
      const [before, after, reveal] = (['before', 'after', 'reveal'] as const).map((name) =>
        content(slots, name, props[name]),
      );
      const { value: _, ...rest } = attrs;
      const inner = h(
        'input',
        mergeProps(model(), rest, {
          ...ids(),
          'data-tk': 'input',
          'data-tone': props.tone,
          'data-scale': props.scale,
          ref: node,
        }),
      );
      if (before === undefined && after === undefined && reveal === undefined) return inner;
      return h('span', { 'data-part': 'box', 'data-scale': props.scale }, [
        [...list(before)],
        inner,
        [...list(after)],
        reveal === undefined ? null : h(Button, { look: 'plain', 'data-part': 'reveal' }, () => [...list(reveal)]),
      ]);
    };
  },
}) as unknown as Part<InputProps, InputSlots, Control<HTMLInputElement>>;
