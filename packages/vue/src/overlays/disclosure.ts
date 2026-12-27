import { defineComponent, h, mergeProps, shallowRef } from 'vue';
import type { DetailsHTMLAttributes } from 'vue';
import { createDisclosureControl } from '@tiles-kit/binding';
import type { Scale, Tone } from '@tiles-kit/components';
import { useDrawn, useTurn } from '../binding/control';
import { box, content, list } from '../binding/nodes';
import type { Part, Props, Slot } from '../binding/part';
import { event, flag, text, words } from '../binding/props';

const disclosure = {
  title: words,
  note: words,
  open: flag,
  defaultOpen: flag,
  look: text<'cards'>(),
  tone: text<Tone>(),
  scale: text<Scale>(),
};
const emits = { 'update:open': event<[open: boolean]>() };

export type DisclosureProps = Props<typeof disclosure, DetailsHTMLAttributes, typeof emits>;
export interface DisclosureSlots {
  default?: Slot;
  title?: Slot;
  icon?: Slot;
  note?: Slot;
}

export const Disclosure = defineComponent({
  name: 'TkDisclosure',
  inheritAttrs: false,
  props: disclosure,
  emits,
  setup(props, { attrs, slots, emit }) {
    const node = shallowRef<HTMLDetailsElement | null>(null);
    const [turn, recheck] = useTurn();
    const control = createDisclosureControl(
      () => ({ open: props.open, defaultOpen: props.defaultOpen, onOpenChange: (open) => emit('update:open', open) }),
      recheck,
    );
    useDrawn(() => control.sync(node.value, turn.value));
    const toggle = (event: Event) => {
      if (event.target === event.currentTarget) control.toggled(event.currentTarget as HTMLDetailsElement);
    };

    return () => {
      void turn.value;
      return h(
        'details',
        mergeProps(attrs, {
          open: control.isOpen,
          onToggle: toggle,
          'data-tk': 'disclosure',
          'data-look': props.look,
          'data-tone': props.tone,
          'data-scale': props.scale,
          ref: node,
        }),
        [
          h('summary', [
            slots['icon']?.({}),
            h('span', { 'data-part': 'title' }, [...list(content(slots, 'title', props.title))]),
            box('span', { 'data-part': 'note' }, content(slots, 'note', props.note)),
          ]),
          h('div', { 'data-part': 'body' }, slots['default']?.()),
        ],
      );
    };
  },
}) as unknown as Part<DisclosureProps, DisclosureSlots>;
