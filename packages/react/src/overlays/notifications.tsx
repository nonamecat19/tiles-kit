import { createContext, use, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { createNotifyControl } from '@tiles-kit/binding';
import type { Notify, NotifyInput } from '@tiles-kit/binding';
import { useLatest } from '../binding/ref';

export type { Notify };

const NotifyContext = createContext<Notify | null>(null);

export interface NotificationsProps extends NotifyInput {
  children?: ReactNode;
}

export function Notifications({ children, ...input }: NotificationsProps): ReactElement {
  const node = useRef<HTMLSpanElement>(null);
  const latest = useLatest<NotifyInput>(input);
  const [control] = useState(() =>
    createNotifyControl(
      () => node.current,
      () => latest.current,
    ),
  );
  useLayoutEffect(() => control.sync());
  useLayoutEffect(() => () => control.destroy(), []);

  return (
    <NotifyContext value={control.notify}>
      <span hidden ref={node} />
      {children}
    </NotifyContext>
  );
}

export function useNotifications(): Notify {
  const notify = use(NotifyContext);
  if (!notify) throw new Error('tiles-kit: useNotifications() needs <Notifications> above it');
  return notify;
}
