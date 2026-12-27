import { defineComponent, h, mergeProps } from 'vue';
import type { ButtonHTMLAttributes } from 'vue';
import type { Scale, Tone } from '@tiles-kit/components';
import type { Part, Props, Slot } from '../binding/part';
import { call, flag, tell, text } from '../binding/props';
import { glyph } from '../controls/glyph';

const chip = {
  tone: text<Tone>(),
  scale: text<Scale>(),
  pressed: flag,
  onRemove: call<[event: MouseEvent]>(),
  removeLabel: text<string>(),
  disabled: flag,
};

type AnyChip = Props<typeof chip, ButtonHTMLAttributes>;
type Shared = Omit<AnyChip, 'pressed' | 'onRemove' | 'removeLabel' | 'disabled' | 'onClick'>;

export interface ChipPlainProps extends Shared {
  pressed?: undefined;
  onRemove?: undefined;
  removeLabel?: undefined;
  disabled?: undefined;
  onClick?: undefined;
}
export interface ChipToggleProps extends Shared {
  pressed: boolean;
  onRemove?: undefined;
  removeLabel?: undefined;
  disabled?: boolean | undefined;
  onClick?: ((event: MouseEvent) => void) | undefined;
}
export interface ChipRemoveProps extends Shared {
  pressed?: undefined;
  onRemove: (event: MouseEvent) => void;
  removeLabel: string;
  disabled?: boolean | undefined;
  onClick?: undefined;
}
export type ChipProps = ChipPlainProps | ChipToggleProps | ChipRemoveProps;
export interface ChipSlots {
  default?: Slot;
  icon?: Slot;
}

export const Chip = defineComponent({
  name: 'TkChip',
  inheritAttrs: false,
  props: chip,
  setup(props, { attrs, slots }) {
    const remove = (event: MouseEvent) => tell(props.onRemove, event);
    return () => {
      const { pressed, disabled } = props;
      const look = { 'data-tk': 'chip', 'data-tone': props.tone, 'data-scale': props.scale };
      const inside = [slots['icon']?.({}), h('span', { 'data-part': 'label' }, slots['default']?.())];
      if (pressed !== undefined)
        return h(
          'button',
          mergeProps({ type: 'button' }, attrs, { disabled, 'aria-pressed': pressed, ...look }),
          inside,
        );
      return h('span', mergeProps(attrs, look), [
        ...inside,
        props.onRemove
          ? h(
              'button',
              { type: 'button', 'data-part': 'remove', 'aria-label': props.removeLabel, disabled, onClick: remove },
              [glyph('remove')],
            )
          : null,
      ]);
    };
  },
}) as unknown as Part<ChipProps, ChipSlots>;
