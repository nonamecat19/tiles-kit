import { useContext, useEffect, useMemo, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import type { Tone } from '@tiles-kit/themes';
import type { Insets } from './overlay';
import { createStore } from './store';
import type { NotificationKind, NotificationPlace, Notify } from './store';
import { ToastContext, ToastHost } from './toasts';

export interface NotificationsProps {
  place?: NotificationPlace | undefined;
  max?: number | undefined;
  duration?: number | undefined;
  tone?: Tone | undefined;
  label?: string | undefined;
  closeLabel?: string | undefined;
  words?: Partial<Record<NotificationKind, string>> | undefined;
  insets?: Insets | undefined;
  children?: ReactNode;
}

const NO_WORDS = {};
const NO_INSETS = {};

export function Notifications({
  place = 'bottom-end',
  max = 3,
  duration,
  tone = 'c',
  label = 'Notifications',
  closeLabel = 'Close',
  words = NO_WORDS,
  insets = NO_INSETS,
  children,
}: NotificationsProps): ReactElement {
  const options = { max, duration, words, onTop: place.startsWith('top') };
  const [store] = useState(() => createStore(options));
  useEffect(() => {
    store.options = options;
  });
  useEffect(() => () => store.empty('destroy'), [store]);
  const toasts = useMemo(
    () => ({ store, look: { place, tone, label, closeLabel, insets } }),
    [store, place, tone, label, closeLabel, insets],
  );
  return (
    <ToastContext value={toasts}>
      {children}
      <ToastHost />
    </ToastContext>
  );
}

export function useNotifications(): Notify {
  const toasts = useContext(ToastContext);
  if (!toasts) throw new Error('tiles-kit: useNotifications() needs <Notifications> above it');
  return toasts.store;
}
