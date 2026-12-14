import { createContext, use, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { notifications } from '@tile-kit/components';
import type {
  NotificationHandle,
  NotificationMessage,
  Notifications as NotificationsWidget,
  NotificationsOptions,
} from '@tile-kit/components';
import { useLatest } from '../binding/ref';
import { same } from '../binding/same';

export interface Notify {
  show(message: NotificationMessage): NotificationHandle;
  clear(): void;
  focus(): void;
}

const NotifyContext = createContext<Notify | null>(null);

export interface NotificationsProps extends Omit<NotificationsOptions, 'root'> {
  children?: ReactNode;
}

export function Notifications({
  children,
  place,
  max,
  duration,
  tone,
  label,
  closeLabel,
  words,
}: NotificationsProps): ReactElement {
  const node = useRef<HTMLSpanElement>(null);
  const live = useRef<{ widget: NotificationsWidget; given: object } | null>(null);
  const options = { max, duration, tone, label, closeLabel, words };
  const latest = useLatest({ place, options });

  const [notify] = useState<Notify>(() => {
    const get = () => {
      if (live.current) return live.current.widget;
      if (!node.current)
        throw new Error('tile-kit: show notifications from an event handler or an effect, not while rendering');
      const root = node.current.closest<HTMLElement>('[data-theme]') ?? node.current.ownerDocument.body;
      const { place: at, options: given } = latest.current;
      const widget = notifications({ ...given, place: at, root });
      live.current = { widget, given };
      return widget;
    };
    return {
      show: (message) => get().show(message),
      clear: () => live.current?.widget.clear(),
      focus: () => live.current?.widget.focus(),
    };
  });

  useLayoutEffect(
    () => () => {
      const old = live.current;
      live.current = null;
      old?.widget.destroy();
    },
    [place],
  );
  useLayoutEffect(() => {
    if (!live.current || same(live.current.given, options)) return;
    live.current.given = options;
    live.current.widget.set(options);
  });

  return (
    <NotifyContext value={notify}>
      {children}
      <span hidden ref={node} />
    </NotifyContext>
  );
}

export function useNotifications(): Notify {
  const notify = use(NotifyContext);
  if (!notify) throw new Error('tile-kit: useNotifications() needs <Notifications> above it');
  return notify;
}
