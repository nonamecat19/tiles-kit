import { mergeProps, shallowRef, useId } from 'vue';
import type { ShallowRef, Slots, VNodeChild } from 'vue';
import { createFloatControl } from '@tiles-kit/binding';
import type { FloatApi } from '@tiles-kit/binding';
import type { Tone } from '@tiles-kit/components';
import { handle, useExpose, useLayer, useTurn } from '../binding/control';
import { content, dressFirst, list, useStyle } from '../binding/nodes';
import type { Slot } from '../binding/part';
import { event, flag, text } from '../binding/props';

export type { FloatApi };

export const float = {
  open: flag,
  side: text<'top' | 'bottom' | 'start' | 'end'>(),
  align: text<'start' | 'center' | 'end'>(),
  tone: text<Tone>(),
};
export const floatEmits = { 'update:open': event<[open: boolean]>() };

export interface FloatSlots {
  default?: Slot;
  trigger?: Slot<{ id: string }>;
}

interface Shared {
  props: {
    readonly open?: boolean | undefined;
    readonly side?: string | undefined;
    readonly align?: string | undefined;
    readonly tone?: Tone | undefined;
  };
  attrs: Record<string, unknown>;
  slots: Readonly<Slots>;
  send: (open: boolean) => void;
}

export function useFloat<O extends object>(
  create: Parameters<typeof createFloatControl<O>>[0],
  options: O,
  { props, attrs, slots, send }: Shared,
): {
  api: FloatApi;
  node: ShallowRef<HTMLDivElement | null>;
  id: () => string;
  draw: (defaults: Record<string, unknown>, marks: Record<string, unknown>) => Record<string, unknown>;
  trigger: () => readonly VNodeChild[];
} {
  const own = useId();
  const node = shallowRef<HTMLDivElement | null>(null);
  const [turn, recheck] = useTurn();
  const [held, give] = useExpose<FloatApi>();
  const styled = useStyle();
  let hasTrigger = false;
  const id = () => (attrs['id'] as string | undefined) ?? own;
  const control = createFloatControl(
    create,
    options,
    () => ({ id: id(), hasTrigger, open: props.open, onOpenChange: send, expose: give }),
    recheck,
  );
  useLayer(control, node, turn);

  return {
    api: handle<FloatApi>(['element', 'isOpen', 'open', 'close'], () => held.current),
    node,
    id,
    draw(defaults, marks) {
      void turn.value;
      const { style, ...rest } = attrs;
      return mergeProps(defaults, rest, {
        id: id(),
        popover: 'auto',
        'data-side': props.side,
        'data-align': props.align,
        'data-tone': props.tone ?? 'c',
        ...marks,
        ref: node,
        ...styled(style),
      });
    },
    trigger() {
      const given = content(slots, 'trigger', undefined, { id: id() });
      hasTrigger = given !== undefined;
      return dressFirst(list(given), () => ({ popovertarget: id() }));
    },
  };
}
