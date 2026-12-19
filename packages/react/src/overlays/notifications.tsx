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

const owners = new WeakMap<NotificationsWidget, Set<object>>();

function release(widget: NotificationsWidget, owner: object) {
  const all = owners.get(widget);
  all?.delete(owner);
  if (!all?.size) widget.destroy();
}

const NotifyContext = createContext<Notify | null>(null);

const defined = (options: object) =>
  Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined));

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
  const live = useRef<{ widget: NotificationsWidget; given: Record<string, unknown> } | null>(null);
  const options = { max, duration, tone, label, closeLabel, words };
  const latest = useLatest({ place, options });

  const [notify] = useState<Notify>(() => {
    const get = () => {
      if (!node.current)
        throw new Error('tile-kit: show notifications from an event handler or an effect, not while rendering');
      const root = node.current.closest<HTMLElement>('[data-theme]') ?? node.current.ownerDocument.body;
      const { place: at, options: given } = latest.current;
      const widget = notifications({ place: at, root });
      const all = owners.get(widget) ?? new Set();
      if (!owners.has(widget)) widget.set(defined(given));
      owners.set(widget, all.add(live));
      if (live.current?.widget !== widget) live.current = { widget, given };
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
      if (old) release(old.widget, live);
    },
    [place],
  );
  useLayoutEffect(() => {
    const now = live.current;
    if (!now) return;
    const changed = Object.entries(options).filter(([name, value]) => !same(now.given[name], value));
    if (!changed.length) return;
    now.given = options;
    now.widget.set(Object.fromEntries(changed));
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
