import { notifications } from '@tiles-kit/components';
import type {
  NotificationHandle,
  NotificationMessage,
  Notifications,
  NotificationsOptions,
} from '@tiles-kit/components';
import { same, snapshot } from '../same';

export interface Notify {
  show(message: NotificationMessage): NotificationHandle;
  clear(): void;
  focus(): void;
}

export type NotifyInput = Omit<NotificationsOptions, 'root'>;

export interface NotifyControl {
  readonly notify: Notify;
  sync(): void;
  destroy(): void;
}

const owners = new WeakMap<Notifications, Set<object>>();

function release(widget: Notifications, owner: object) {
  const all = owners.get(widget);
  all?.delete(owner);
  if (!all?.size) widget.destroy();
}

const defined = (options: object) =>
  Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined));

function optionsOf({ max, duration, tone, label, closeLabel, words }: NotifyInput): Record<string, unknown> {
  return { max, duration, tone, label, closeLabel, words: snapshot(words) };
}

export function createNotifyControl(
  find: () => HTMLElement | null | undefined,
  read: () => NotifyInput,
): NotifyControl {
  const owner = {};
  let live: { widget: Notifications; place: NotifyInput['place']; given: Record<string, unknown> } | null = null;

  const drop = () => {
    const old = live;
    live = null;
    if (old) release(old.widget, owner);
  };

  const get = () => {
    const node = find();
    if (!node) throw new Error('tiles-kit: show notifications from an event handler or an effect, not while rendering');
    const root = node.closest<HTMLElement>('[data-theme]') ?? node.ownerDocument.body;
    const input = read();
    const given = optionsOf(input);
    const widget = notifications({ place: input.place, root });
    const all = owners.get(widget) ?? new Set();
    if (!owners.has(widget)) widget.set(defined(given));
    owners.set(widget, all.add(owner));
    if (live?.widget !== widget) {
      drop();
      live = { widget, place: input.place, given };
    }
    return widget;
  };

  return {
    notify: {
      show: (message) => get().show(message),
      clear: () => live?.widget.clear(),
      focus: () => live?.widget.focus(),
    },
    sync() {
      const input = read();
      if (live && live.place !== input.place) drop();
      if (!live) return;
      const { given, widget } = live;
      const options = optionsOf(input);
      const changed = Object.entries(options).filter(([name, value]) => !same(given[name], value));
      if (!changed.length) return;
      live.given = options;
      widget.set(Object.fromEntries(changed));
    },
    destroy: drop,
  };
}
