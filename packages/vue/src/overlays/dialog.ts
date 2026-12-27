import { defineComponent, h, inject, mergeProps, provide, shallowRef, useId } from 'vue';
import type { DialogHTMLAttributes, InjectionKey } from 'vue';
import { createDialogControl } from '@tiles-kit/binding';
import type { DialogApi, DialogSubmitEvent } from '@tiles-kit/binding';
import type { Scale, Tone } from '@tiles-kit/components';
import { handle, useDrawn, useExpose, useLayer, useTurn } from '../binding/control';
import { box, content, useStyle } from '../binding/nodes';
import type { Part, Props, Slot } from '../binding/part';
import { event, flag, text, words } from '../binding/props';
import { Button } from '../controls/button';
import type { ButtonProps, ButtonSlots } from '../controls/button';
import { glyph } from '../controls/glyph';

export type { DialogApi, DialogSubmitEvent };

const CLOSE: InjectionKey<((value?: string) => void) | null> = Symbol('tiles-kit close');

const dialog = {
  open: flag,
  title: words,
  tone: text<Tone>(),
  scale: text<Scale>(),
  side: text<'start' | 'end' | 'bottom'>(),
  closeLabel: text<string>(),
  dismiss: flag,
  locked: flag,
  form: flag,
};
const emits = {
  'update:open': event<[open: boolean]>(),
  close: event<[value: string]>(),
  submit: event<[event: DialogSubmitEvent]>(),
};

export type DialogProps = Props<typeof dialog, DialogHTMLAttributes, typeof emits>;
export interface DialogSlots {
  default?: Slot;
  title?: Slot;
  actions?: Slot;
}

function closeMenu(el: HTMLElement | null): void {
  const { activeElement } = (el?.getRootNode() ?? {}) as Partial<DocumentOrShadowRoot>;
  activeElement?.closest<HTMLElement>('[data-tk="menu"]:popover-open')?.hidePopover();
}

export const Dialog = defineComponent({
  name: 'TkDialog',
  inheritAttrs: false,
  props: dialog,
  emits,
  setup(props, { attrs, slots, emit, expose }) {
    const id = useId();
    const node = shallowRef<HTMLDialogElement | null>(null);
    const [turn, recheck] = useTurn();
    const [held, give] = useExpose<DialogApi>();
    const styled = useStyle();
    const control = createDialogControl(
      () => ({
        open: props.open ?? false,
        onClose(value) {
          emit('close', value);
          emit('update:open', false);
        },
        onSubmit: (submitted) => emit('submit', submitted),
        dismiss: props.dismiss,
        locked: props.locked,
        expose: give,
      }),
      recheck,
    );
    useDrawn(() => {
      if (props.open && !held.current?.isOpen) closeMenu(node.value);
    });
    useLayer(control, node, turn);
    provide(CLOSE, control.close);
    expose(handle<DialogApi>(['element', 'isOpen', 'close'], () => held.current));

    return () => {
      void turn.value;
      const title = content(slots, 'title', props.title);
      const heading = box('h2', { 'data-part': 'title', id: `${id}-title` }, title);
      const inside = [
        props.closeLabel === undefined
          ? heading
          : h('div', { 'data-part': 'head' }, [
              heading,
              h(
                DialogClose,
                { 'data-part': 'close', look: 'plain', scale: 's', icon: true, 'aria-label': props.closeLabel },
                { default: () => glyph('clear') },
              ),
            ]),
        slots['default']?.(),
        box('div', { 'data-part': 'actions' }, content(slots, 'actions')),
      ];
      const { style, ...rest } = attrs;
      return h(
        'dialog',
        mergeProps(
          { 'aria-labelledby': title !== undefined && !attrs['aria-label'] ? `${id}-title` : undefined },
          rest,
          {
            'data-tk': 'dialog',
            'data-tone': props.tone ?? 'c',
            'data-scale': props.scale,
            'data-side': props.side,
            ref: node,
            ...styled(style),
          },
        ),
        [
          props.form === false
            ? h('div', { 'data-part': 'panel' }, inside)
            : h('form', { method: 'dialog', 'data-part': 'panel' }, inside),
        ],
      );
    };
  },
}) as unknown as Part<DialogProps, DialogSlots, DialogApi>;

const close = { value: text<string>(), look: text<NonNullable<ButtonProps['look']>>() };

export type DialogCloseProps = Props<typeof close, Omit<ButtonProps, 'as' | 'type'>>;

export const DialogClose = defineComponent({
  name: 'TkDialogClose',
  inheritAttrs: false,
  props: close,
  setup(props, { attrs, slots }) {
    const shut = inject(CLOSE, null);
    const click = (event: MouseEvent) => {
      if (!event.defaultPrevented) shut?.(props.value);
    };
    return () =>
      h(Button, mergeProps(attrs, { look: props.look ?? 'line', onClick: click }), { default: slots['default'] });
  },
}) as unknown as Part<DialogCloseProps, ButtonSlots>;
