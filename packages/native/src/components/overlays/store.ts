import type { Tone } from '@tiles-kit/themes';
import { WORDS } from '../display/signs';
import type { Kind } from '../display/signs';

export type NotificationKind = Kind;
export type NotificationPlace = 'top' | 'top-start' | 'top-end' | 'bottom' | 'bottom-start' | 'bottom-end';
export type NotificationCloseReason = 'action' | 'close' | 'timeout' | 'clear' | 'destroy';

export interface NotificationAction {
  text: string;
  onPress?: (() => void) | undefined;
}

export interface NotificationMessage {
  title: string;
  text?: string | undefined;
  kind?: NotificationKind | undefined;
  tone?: Tone | undefined;
  actions?: readonly NotificationAction[] | undefined;
  duration?: number | undefined;
  urgent?: boolean | undefined;
  onClose?: ((reason: NotificationCloseReason) => void) | undefined;
}

export interface NotificationHandle {
  close(): void;
  update(message: Partial<NotificationMessage>): void;
}

export interface Notify {
  show(message: NotificationMessage): NotificationHandle;
  clear(): void;
  focus(): void;
}

export interface StoreOptions {
  max: number;
  duration: number | undefined;
  onTop: boolean;
  words: Partial<Record<NotificationKind, string>>;
}

export interface Item {
  readonly id: number;
  message: NotificationMessage;
  left: number;
  fresh: boolean;
  version: number;
}

export interface Snapshot {
  shown: readonly Item[];
  hosts: readonly string[];
}

export interface Store extends Notify {
  options: StoreOptions;
  read(): Snapshot;
  listen(listener: () => void): () => void;
  remove(item: Item, reason: NotificationCloseReason): void;
  empty(reason: NotificationCloseReason): void;
  enter(host: string): () => void;
  fill(part: number): void;
  onSay: (text: string, urgent: boolean) => void;
  onFocus: (item: Item) => void;
}

const MOST = 0.6;

export const wordOf = (words: StoreOptions['words'], kind: NotificationKind): string => words[kind] ?? WORDS[kind];

export function createStore(first: StoreOptions): Store {
  let now: Snapshot = { shown: [], hosts: [] };
  let queue: readonly Item[] = [];
  let count = 0;
  let filled = 0;
  const listeners = new Set<() => void>();
  const set = (next: Partial<Snapshot>) => {
    now = { ...now, ...next };
    for (const listener of listeners) listener();
  };

  const timeOf = ({ actions, duration = store.options.duration, title, text = '' }: NotificationMessage) => {
    if (actions?.length || duration === 0) return Infinity;
    return duration ?? Math.max(8000, 3000 + 90 * (title.length + text.length));
  };
  const say = ({ kind, title, text, urgent = false }: NotificationMessage) =>
    store.onSay(`${kind ? `${wordOf(store.options.words, kind)}: ` : ''}${title}${text ? `. ${text}` : ''}`, urgent);
  const advance = () => {
    const came: Item[] = [];
    while (queue.length) {
      const item = queue[0]!;
      const isFull = now.shown.length + came.length >= store.options.max || filled >= MOST;
      if (isFull && !item.message.urgent) break;
      queue = queue.slice(1);
      came.push(item);
    }
    if (!came.length) return;
    set({ shown: store.options.onTop ? [...came.reverse(), ...now.shown] : [...now.shown, ...came] });
    for (const item of came) say(item.message);
  };

  const store: Store = {
    options: first,
    onSay: () => {},
    onFocus: () => {},
    read: () => now,
    listen(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    enter(host) {
      set({ hosts: [...now.hosts, host] });
      return () => set({ hosts: now.hosts.filter((one) => one !== host) });
    },
    fill(part) {
      filled = part;
      advance();
    },
    remove(item, reason) {
      if (queue.includes(item)) queue = queue.filter((one) => one !== item);
      else if (now.shown.includes(item)) set({ shown: now.shown.filter((one) => one !== item) });
      else return;
      item.message.onClose?.(reason);
      advance();
    },
    show(message) {
      const item: Item = { id: ++count, message, left: timeOf(message), fresh: true, version: 0 };
      queue = message.urgent ? [item, ...queue] : [...queue, item];
      advance();
      return {
        close: () => store.remove(item, 'close'),
        update(change) {
          const old = item.message;
          item.message = { ...old, ...change };
          item.left = timeOf(item.message);
          item.version++;
          if (!now.shown.includes(item)) return;
          set({ shown: [...now.shown] });
          const { title, text, kind } = item.message;
          if (old.title !== title || old.text !== text || old.kind !== kind) say(item.message);
        },
      };
    },
    clear: () => store.empty('clear'),
    empty(reason) {
      const all = [...queue, ...now.shown];
      queue = [];
      set({ shown: [] });
      for (const item of all) item.message.onClose?.(reason);
    },
    focus() {
      const item = store.options.onTop ? now.shown[0] : now.shown.at(-1);
      if (item) store.onFocus(item);
    },
  };
  return store;
}
