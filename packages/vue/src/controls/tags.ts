import { defineComponent, h, mergeProps, shallowRef } from 'vue';
import type { InputHTMLAttributes } from 'vue';
import { createTagsControl } from '@tiles-kit/binding';
import type { Scale, TagsWords } from '@tiles-kit/components';
import { elementOf, follow, useControl } from '../binding/control';
import type { Control, Part, Props } from '../binding/part';
import { event, flag, given, text } from '../binding/props';
import { useField } from './around';

const tags = {
  modelValue: given<readonly string[]>(Array),
  defaultValue: given<readonly string[]>(Array),
  duplicates: flag,
  words: given<Partial<TagsWords>>(Object),
  required: flag,
  scale: text<Scale>(),
};
const emits = { 'update:modelValue': event<[values: string[]]>() };

export type TagsProps = Props<typeof tags, Omit<InputHTMLAttributes, 'type' | 'value'>, typeof emits>;

export const Tags = defineComponent({
  name: 'TkTags',
  inheritAttrs: false,
  props: tags,
  emits,
  setup(props, { attrs, emit, expose }) {
    const node = shallowRef<HTMLDivElement | null>(null);
    const input = shallowRef<HTMLInputElement | null>(null);
    const { ids } = useField(attrs);
    const kind = () => String(props.required);
    const control = createTagsControl(() => ({
      value: props.modelValue,
      defaultValue: props.defaultValue,
      onValueChange: (values) => emit('update:modelValue', values),
      duplicates: props.duplicates,
      words: props.words,
      rebuild: kind(),
      mutable: true,
    }));
    useControl(control, node);
    expose(elementOf(input));

    return () => {
      follow(props.modelValue, props.words);
      const { class: className, style, ...rest } = attrs;
      return h(
        'div',
        mergeProps(
          { class: className, ...(style ? { style } : {}) },
          { key: kind(), 'data-tk': 'tags', 'data-part': 'box', 'data-scale': props.scale, ref: node },
        ),
        [
          h(
            'input',
            mergeProps({ autocomplete: 'off' }, rest, {
              ...ids(),
              required: props.required,
              type: 'text',
              '^value': control.first.join(', '),
              'data-tk': 'input',
              'data-scale': props.scale,
              ref: input,
            }),
          ),
        ],
      );
    };
  },
}) as unknown as Part<TagsProps, {}, Control<HTMLInputElement>>;
