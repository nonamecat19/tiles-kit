import { defineComponent, h, inject, onBeforeUnmount, provide, shallowRef } from 'vue';
import type { InjectionKey } from 'vue';
import { createNotifyControl } from '@tiles-kit/binding';
import type { Notify, NotifyInput } from '@tiles-kit/binding';
import type { Tone } from '@tiles-kit/components';
import { follow, useDrawn } from '../binding/control';
import type { Part, Props, Slot } from '../binding/part';
import { count, given, text } from '../binding/props';

export type { Notify };

const NOTIFY: InjectionKey<Notify | null> = Symbol('tiles-kit notify');

const input = {
  place: text<NonNullable<NotifyInput['place']>>(),
  max: count,
  duration: count,
  tone: text<Tone>(),
  label: text<string>(),
  closeLabel: text<string>(),
  words: given<NonNullable<NotifyInput['words']>>(Object),
};

export type NotificationsProps = Props<typeof input>;
export interface NotificationsSlots {
  default?: Slot;
}

export const Notifications = defineComponent({
  name: 'TkNotifications',
  inheritAttrs: false,
  props: input,
  setup(props, { slots, expose }) {
    const node = shallowRef<HTMLSpanElement | null>(null);
    const control = createNotifyControl(
      () => node.value,
      () => props,
    );
    useDrawn(() => control.sync());
    onBeforeUnmount(() => control.destroy());
    provide(NOTIFY, control.notify);
    expose(control.notify);
    return () => {
      follow(props.words);
      return [h('span', { hidden: true, ref: node }), slots['default']?.()];
    };
  },
}) as unknown as Part<NotificationsProps, NotificationsSlots, Notify>;

export function useNotifications(): Notify {
  const notify = inject(NOTIFY, null);
  if (!notify) throw new Error('tiles-kit: useNotifications() needs <Notifications> above it');
  return notify;
}
