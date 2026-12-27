import { defineComponent, h } from 'vue';
import type { HTMLAttributes } from 'vue';
import { popover } from '@tiles-kit/components';
import type { Scale } from '@tiles-kit/components';
import { box, content, roots } from '../binding/nodes';
import type { Part, Props, Slot } from '../binding/part';
import { text, words } from '../binding/props';
import { float, floatEmits, useFloat } from './float';
import type { FloatApi, FloatSlots } from './float';

export type PopoverApi = FloatApi;

const card = { ...float, title: words, scale: text<Scale>() };

export type PopoverProps = Props<typeof card, HTMLAttributes, typeof floatEmits>;
export interface PopoverSlots extends FloatSlots {
  title?: Slot;
}

export const Popover = defineComponent({
  name: 'TkPopover',
  inheritAttrs: false,
  props: card,
  emits: floatEmits,
  setup(props, { attrs, slots, emit, expose }) {
    const { api, id, draw, trigger } = useFloat(
      (el, options) => popover(el, options),
      {},
      { props, attrs, slots, send: (open) => emit('update:open', open) },
    );
    expose(api);
    return () => {
      const title = content(slots, 'title', props.title);
      const name = `${id()}-title`;
      return roots([
        [...trigger()],
        h(
          'div',
          draw(
            { role: 'group', 'aria-labelledby': title !== undefined && !attrs['aria-label'] ? name : undefined },
            { 'data-tk': 'popover', 'data-scale': props.scale },
          ),
          [
            h('div', { 'data-part': 'panel' }, [
              box('h2', { 'data-part': 'title', id: name }, title),
              slots['default']?.(),
            ]),
          ],
        ),
      ]);
    };
  },
}) as unknown as Part<PopoverProps, PopoverSlots, PopoverApi>;
