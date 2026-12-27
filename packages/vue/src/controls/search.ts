import { defineComponent, h, mergeProps, shallowRef } from 'vue';
import type { InputHTMLAttributes } from 'vue';
import { search } from '@tiles-kit/components';
import type { Scale, SearchOptions } from '@tiles-kit/components';
import { elementOf, useWidget } from '../binding/control';
import type { Control, Part, Props, Slot } from '../binding/part';
import { event, given, text, words } from '../binding/props';
import { useField } from './around';
import { Button } from './button';
import { glyph } from './glyph';
import { useText } from './model';
import type { TextModifiers } from './model';

const query = {
  modelValue: given<string | null>(String),
  modelModifiers: given<TextModifiers>(Object),
  defaultValue: words,
  clearLabel: text<string>(),
  scale: text<Scale>(),
};
const emits = { 'update:modelValue': event<[value: string]>(), clear: event<[]>() };

export type SearchProps = Props<typeof query, Omit<InputHTMLAttributes, 'type'>, typeof emits>;
export interface SearchSlots {
  icon?: Slot;
}

export const Search = defineComponent({
  name: 'TkSearch',
  inheritAttrs: false,
  props: query,
  emits,
  setup(props, { attrs, slots, emit, expose }) {
    const input = shallowRef<HTMLInputElement | null>(null);
    const { ids } = useField(attrs);
    const first = props.defaultValue === undefined ? undefined : String(props.defaultValue);
    const [node] = useWidget(
      (el: HTMLSpanElement, options: SearchOptions) => search(el, options),
      () => ({ onClear: () => emit('clear') }),
    );
    const model = useText(input, () => ({
      value: props.modelValue,
      loose: attrs['value'],
      first,
      modifiers: props.modelModifiers,
      send: (el) => emit('update:modelValue', el.value),
    }));
    expose(elementOf(input));

    return () => {
      const { class: className, style, value: _, ...rest } = attrs;
      return h(
        'span',
        mergeProps(
          { class: className, ...(style ? { style } : {}) },
          { 'data-tk': 'search', 'data-part': 'box', 'data-scale': props.scale, ref: node },
        ),
        [
          slots['icon'] ? slots['icon']({}) : glyph('search'),
          h(
            'input',
            mergeProps(model(), rest, {
              ...ids(),
              type: 'search',
              'data-tk': 'input',
              'data-scale': props.scale,
              ref: input,
            }),
          ),
          h(
            Button,
            { 'data-part': 'clear', look: 'plain', icon: true, 'aria-label': props.clearLabel ?? 'Clear' },
            () => glyph('clear'),
          ),
        ],
      );
    };
  },
}) as unknown as Part<SearchProps, SearchSlots, Control<HTMLInputElement>>;
