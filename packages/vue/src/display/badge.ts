import { defineComponent, h, mergeProps } from 'vue';
import type { HTMLAttributes } from 'vue';
import type { NotificationKind, Scale, Tone } from '@tiles-kit/components';
import type { Part, Props, Slot } from '../binding/part';
import { flag, needed, text } from '../binding/props';

const badge = {
  kind: text<NotificationKind>(),
  dot: flag,
  look: text<'hot' | 'soft' | 'line' | 'plain'>(),
  tone: text<Tone>(),
  scale: text<Scale>(),
};

export type BadgeProps = Props<typeof badge, HTMLAttributes>;
export interface BadgeSlots {
  default?: Slot;
}

export const Badge = defineComponent({
  name: 'TkBadge',
  inheritAttrs: false,
  props: badge,
  setup(props, { attrs, slots }) {
    return () => {
      const { kind, dot = kind !== undefined } = props;
      return h(
        'span',
        mergeProps(attrs, {
          'data-tk': 'badge',
          'data-kind': kind,
          'data-look': props.look,
          'data-tone': kind && kind !== 'info' ? undefined : props.tone,
          'data-scale': props.scale,
        }),
        [dot ? h('span', { 'data-part': 'mark', 'aria-hidden': 'true' }) : null, slots['default']?.()],
      );
    };
  },
}) as unknown as Part<BadgeProps, BadgeSlots>;

const dot = { label: needed<string>(String), kind: text<NotificationKind>(), scale: text<Scale>() };

export type DotProps = Props<typeof dot, HTMLAttributes>;

export const Dot = defineComponent({
  name: 'TkDot',
  inheritAttrs: false,
  props: dot,
  setup: (props, { attrs }) => {
    return () =>
      h(
        'span',
        mergeProps({ role: 'img', 'aria-label': props.label }, attrs, {
          'data-tk': 'dot',
          'data-kind': props.kind,
          'data-scale': props.scale,
        }),
      );
  },
}) as unknown as Part<DotProps>;

export type KbdProps = HTMLAttributes;
export interface KbdSlots {
  default?: Slot;
}

export const Kbd = defineComponent({
  name: 'TkKbd',
  inheritAttrs: false,
  setup: (_, { attrs, slots }) => {
    return () => h('kbd', mergeProps(attrs, { 'data-tk': 'kbd' }), slots['default']?.());
  },
}) as unknown as Part<KbdProps, KbdSlots>;
