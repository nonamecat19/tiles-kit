import { defineComponent, h, mergeProps, shallowRef, useId } from 'vue';
import { handle } from '../binding/control';
import { box, content, list } from '../binding/nodes';
import type { Part, Props, Slot } from '../binding/part';
import { event, flag, text, words } from '../binding/props';
import { Button } from '../controls/button';
import { glyph } from '../controls/glyph';
import { Dialog, DialogClose } from './dialog';
import type { DialogApi, DialogProps } from './dialog';

const confirm = {
  open: flag,
  title: words,
  confirmLabel: words,
  cancelLabel: words,
  danger: flag,
  busy: flag,
  scale: text<NonNullable<DialogProps['scale']>>(),
};
const emits = { 'update:open': event<[open: boolean]>(), confirm: event<[]>(), cancel: event<[]>() };

export type ConfirmProps = Props<
  typeof confirm,
  Omit<DialogProps, 'onClose' | 'onSubmit' | 'dismiss' | 'locked' | 'form' | 'side' | 'closeLabel'>,
  typeof emits
>;
export interface ConfirmSlots {
  default?: Slot;
  title?: Slot;
  confirmLabel?: Slot;
  cancelLabel?: Slot;
}

export const Confirm = defineComponent({
  name: 'TkConfirm',
  inheritAttrs: false,
  props: confirm,
  emits,
  setup(props, { attrs, slots, emit, expose }) {
    const id = useId();
    const dialog = shallowRef<DialogApi | null>(null);
    expose(handle<DialogApi>(['element', 'isOpen', 'close'], () => dialog.value));
    const cancel = (event: MouseEvent) => {
      if (props.busy) event.preventDefault();
    };
    const accept = () => {
      if (!props.busy) emit('confirm');
    };

    return () => {
      const { busy = false, danger } = props;
      const inside = content(slots, 'default');
      const title = content(slots, 'title', props.title);
      return h(
        Dialog,
        mergeProps(
          { role: 'alertdialog', 'aria-describedby': inside === undefined ? undefined : id, closedby: undefined },
          attrs,
          {
            open: props.open ?? false,
            scale: props.scale ?? 's',
            form: false,
            dismiss: false,
            locked: busy,
            onClose: () => emit('cancel'),
            'onUpdate:open': (open: boolean) => emit('update:open', open),
            ref: dialog,
          },
        ),
        {
          title: title === undefined ? undefined : () => [...list(title)],
          default: () => box('div', { 'data-part': 'text', id }, inside),
          actions: () => [
            h(
              DialogClose,
              { 'aria-disabled': busy || undefined, onClick: cancel },
              { default: () => [...list(content(slots, 'cancelLabel', props.cancelLabel ?? 'Cancel'))] },
            ),
            h(
              Button,
              { kind: danger ? 'error' : undefined, busy, onClick: accept },
              {
                default: () => [
                  danger ? glyph('danger') : null,
                  ...list(content(slots, 'confirmLabel', props.confirmLabel ?? 'OK')),
                ],
              },
            ),
          ],
        },
      );
    };
  },
}) as unknown as Part<ConfirmProps, ConfirmSlots, DialogApi>;
