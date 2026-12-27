import { defineComponent, h, mergeProps } from 'vue';
import type { HTMLAttributes } from 'vue';
import type { Scale } from '@tiles-kit/components';
import { content, list } from '../binding/nodes';
import type { Part, Props, Slot } from '../binding/part';
import { count, flag, text, words } from '../binding/props';

const spinner = { label: words, hideLabel: flag, scale: text<Scale>() };

export type SpinnerProps = Props<typeof spinner, HTMLAttributes>;
export interface SpinnerSlots {
  label?: Slot;
}

export const Spinner = defineComponent({
  name: 'TkSpinner',
  inheritAttrs: false,
  props: spinner,
  setup: (props, { attrs, slots }) => {
    return () =>
      h('span', mergeProps({ role: 'status' }, attrs, { 'data-tk': 'spinner', 'data-scale': props.scale }), [
        h('span', { 'data-part': props.hideLabel ? 'word' : 'label' }, [...list(content(slots, 'label', props.label))]),
      ]);
  },
}) as unknown as Part<SpinnerProps, SpinnerSlots>;

const skeleton = { shape: text<'line' | 'block' | 'circle'>(), scale: text<Scale>() };

export type SkeletonProps = Props<typeof skeleton, HTMLAttributes>;

export const Skeleton = defineComponent({
  name: 'TkSkeleton',
  inheritAttrs: false,
  props: skeleton,
  setup: (props, { attrs }) => {
    return () =>
      h(
        'span',
        mergeProps({ 'aria-hidden': 'true' }, attrs, {
          'data-tk': 'skeleton',
          'data-shape': props.shape ?? 'line',
          'data-scale': props.scale,
        }),
      );
  },
}) as unknown as Part<SkeletonProps>;

const loading = { label: words, lines: count };

export type LoadingProps = Props<typeof loading, HTMLAttributes>;
export interface LoadingSlots {
  default?: Slot;
  label?: Slot;
}

export const Loading = defineComponent({
  name: 'TkLoading',
  inheritAttrs: false,
  props: loading,
  setup: (props, { attrs, slots }) => {
    return () => {
      const { lines = 3 } = props;
      const inside =
        content(slots, 'default') ??
        Array.from({ length: lines }, (_, i) =>
          h(Skeleton, { key: i, ...(i > 0 && i === lines - 1 ? { style: { width: '60%' } } : {}) }),
        );
      return h('div', mergeProps({ role: 'status', 'aria-busy': 'true' }, attrs, { 'data-tk': 'loading' }), [
        h('span', { 'data-part': 'word' }, [...list(content(slots, 'label', props.label))]),
        [...list(inside)],
      ]);
    };
  },
}) as unknown as Part<LoadingProps, LoadingSlots>;
