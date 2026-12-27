import { getContext, setContext } from 'svelte';
import type { Notify } from '@tiles-kit/binding';

const KEY = Symbol('tiles-kit notifications');
export const giveNotify = (notify: Notify): Notify => setContext(KEY, notify);

export function useNotifications(): Notify {
  const notify = getContext<Notify | undefined>(KEY);
  if (!notify) throw new Error('tiles-kit: useNotifications() needs <Notifications> above it');
  return notify;
}
