import { defineComponent, mergeProps } from 'vue';
import type { ButtonHTMLAttributes } from 'vue';
import { buttonMarks } from '@tiles-kit/binding';
import type { ButtonLook } from '@tiles-kit/binding';
import type { Scale, StatusKind, Tone } from '@tiles-kit/components';
import { element } from '../binding/nodes';
import type { AnyTag, As, Part, Props, Slot } from '../binding/part';
import { flag, given, text } from '../binding/props';

export type { ButtonLook };

const button = {
  as: given<As>([String, Object, Function]),
  look: text<NonNullable<ButtonLook['look']>>(),
  kind: text<StatusKind>(),
  tone: text<Tone>(),
  scale: text<Scale>(),
  icon: flag,
  busy: flag,
  pressed: flag,
};

export type ButtonProps = Props<typeof button, ButtonHTMLAttributes & AnyTag>;
export interface ButtonSlots {
  default?: Slot;
}

export const Button = defineComponent({
  name: 'TkButton',
  inheritAttrs: false,
  props: button,
  setup(props, { attrs, slots }) {
    return () => {
      const as = props.as ?? 'button';
      return element(
        as,
        mergeProps({ 'aria-busy': props.busy || undefined, 'aria-pressed': props.pressed }, attrs, {
          type: attrs['type'] ?? (as === 'button' ? 'button' : undefined),
          ...buttonMarks(props),
        }),
        slots['default']?.() ?? [],
      );
    };
  },
}) as unknown as Part<ButtonProps, ButtonSlots>;
