import { defineComponent, h, mergeProps, provide, ref, shallowRef, useId } from 'vue';
import type { HTMLAttributes } from 'vue';
import { createFieldBinding, hintId } from '@tiles-kit/binding';
import type { FieldApi } from '@tiles-kit/binding';
import type { FieldControl } from '@tiles-kit/components';
import { handle, useControl, useExpose } from '../binding/control';
import { box, content, list } from '../binding/nodes';
import type { Part, Props, Slot } from '../binding/part';
import { given, text, words } from '../binding/props';
import { FIELD } from './around';

export type { FieldApi };

const field = {
  label: words,
  id: text<string>(),
  hint: words,
  error: text<string>(),
  message: given<(control: FieldControl) => string>(Function),
};

export type FieldProps = Omit<Props<typeof field, HTMLAttributes>, 'error'> & { error?: string | null | undefined };
export interface FieldSlots {
  default?: Slot;
  label?: Slot;
  hint?: Slot;
}

export const Field = defineComponent({
  name: 'TkField',
  inheritAttrs: false,
  props: field,
  setup(props, { attrs, slots, expose }) {
    const own = useId();
    const node = shallowRef<HTMLDivElement | null>(null);
    const hasHint = ref(false);
    const [held, give] = useExpose<FieldApi>();
    const binding = createFieldBinding(() => ({
      error: props.error,
      message: props.message,
      expose: give,
      mutable: true,
    }));
    const id = () => props.id ?? own;
    useControl(binding, node);
    provide(FIELD, {
      get id() {
        return id();
      },
      get label() {
        return slots['label'] || props.label === undefined ? undefined : String(props.label);
      },
      get hint() {
        return hasHint.value ? hintId(id()) : undefined;
      },
      refresh: binding.refresh,
    });
    expose(handle<FieldApi>(['element', 'control', 'check', 'setError'], () => held.current));

    return () => {
      const hint = content(slots, 'hint', props.hint);
      hasHint.value = hint !== undefined;
      return h('div', mergeProps(attrs, { 'data-tk': 'field', ref: node }), [
        h('label', { for: id() }, [...list(content(slots, 'label', props.label))]),
        slots['default']?.(),
        box('p', { 'data-part': 'hint', id: hintId(id()) }, hint),
        h('p', { 'data-part': 'error' }),
      ]);
    };
  },
}) as unknown as Part<FieldProps, FieldSlots, Partial<FieldApi>>;
