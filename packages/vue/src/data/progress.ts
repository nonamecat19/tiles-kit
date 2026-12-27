import { defineComponent, h, mergeProps, useId } from 'vue';
import type { HTMLAttributes, ProgressHTMLAttributes } from 'vue';
import { progressLook } from '@tiles-kit/binding';
import { progress } from '@tiles-kit/components';
import type { Progress as ProgressWidget, ProgressOptions, Scale, StatusKind } from '@tiles-kit/components';
import { elementOf, follow, useWidget } from '../binding/control';
import { content, list, useStyle } from '../binding/nodes';
import type { Control, Part, Props, Slot } from '../binding/part';
import { count, given, needed, text, words } from '../binding/props';

const shared = {
  value: needed<number | null>([Number, null as never]),
  max: count,
  format: given<NonNullable<ProgressOptions['format']>>([Object, Function]),
  locale: text<string>(),
  waiting: text<string>(),
  kind: text<StatusKind>(),
  scale: text<Scale>(),
};
const bar = { ...shared, label: words };
const ring = { ...shared, label: needed<string>(String) };

export type ProgressProps = Props<typeof bar, ProgressHTMLAttributes>;
export type RingProps = Props<typeof ring, HTMLAttributes>;
export interface ProgressSlots {
  label?: Slot;
}

function useProgress<E extends HTMLElement>(props: ProgressOptions) {
  const options = (): ProgressOptions => {
    const { value, max, format, locale, waiting } = props;
    return { value, max, format, locale, waiting };
  };
  const [node] = useWidget<E, ProgressOptions, ProgressWidget>((el, given) => progress(el, given), options);
  const look = () => {
    follow(props.format);
    return progressLook(options());
  };
  return { node, look };
}

export const Progress = defineComponent({
  name: 'TkProgress',
  inheritAttrs: false,
  props: bar,
  setup(props, { attrs, slots, expose }) {
    const own = useId();
    const { node, look } = useProgress<HTMLProgressElement>(props);
    expose(elementOf(node));
    return () => {
      const view = look();
      const id = attrs['id'] ?? own;
      return h('div', { 'data-tk': 'measure' }, [
        h('label', { for: id }, [...list(content(slots, 'label', props.label))]),
        h('span', { 'data-part': 'value' }, view.text),
        h(
          'progress',
          mergeProps(attrs, {
            id,
            'data-tk': 'progress',
            'data-kind': props.kind,
            'data-scale': props.scale,
            max: view.max,
            value: view.value,
            ref: node,
          }),
        ),
      ]);
    };
  },
}) as unknown as Part<ProgressProps, ProgressSlots, Control<HTMLProgressElement>>;

export const Ring = defineComponent({
  name: 'TkRing',
  inheritAttrs: false,
  props: ring,
  setup(props, { attrs }) {
    const styled = useStyle();
    const { node, look } = useProgress<HTMLDivElement>(props);
    return () => {
      const view = look();
      const { style, ...rest } = attrs;
      return h(
        'div',
        mergeProps(rest, {
          'data-tk': 'ring',
          'data-kind': props.kind,
          'data-scale': props.scale,
          role: 'progressbar',
          'aria-label': props.label,
          'aria-valuemin': 0,
          'aria-valuemax': view.max,
          'aria-valuenow': view.value,
          ref: node,
          ...styled(view.share === null ? undefined : { '--tk-progress': view.share }, style),
        }),
        [h('span', { 'data-part': 'value' }, view.text)],
      );
    };
  },
}) as unknown as Part<RingProps>;
