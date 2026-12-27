import type { ThemePlace } from '@tiles-kit/themes';
import { history } from './history.ts';
import { change, current, decode, encode } from './state.ts';
import type { Design } from './state.ts';

export interface Session {
  readonly now: Design;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  set(place: ThemePlace, name: string, value: string | undefined, group?: string): void;
  put(next: Design, group?: string): void;
  original(place: ThemePlace, name: string): string | undefined;
  closeGroup(): void;
  undo(): void;
  redo(): void;
  load(state: string): void;
  onChange(run: () => void): () => void;
  destroy(): void;
}

const QUIET = 300;

export function createSession({ state, onState }: { state: string; onState(state: string): void }): Session {
  const past = history<Design>(decode(state));
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let told = encode(past.now);
  let pending: string[] = [];

  const tell = () => {
    const now = encode(past.now);
    if (now === told) return;
    told = now;
    pending.push(now);
    onState(now);
  };
  const changed = () => {
    clearTimeout(timer);
    timer = setTimeout(tell, QUIET);
    for (const run of listeners) run();
  };
  const put = (next: Design, group?: string) => {
    if (encode(next) === encode(past.now)) return;
    past.put(next, group);
    changed();
  };

  return {
    get now() {
      return past.now;
    },
    get canUndo() {
      return past.canUndo;
    },
    get canRedo() {
      return past.canRedo;
    },
    put,
    set: (place, name, value, group) => put(change(past.now, place, name, value), group),
    original: (place, name) => current(change(past.now, place, name, undefined), place, name),
    closeGroup: () => past.close(),
    undo() {
      past.undo();
      changed();
    },
    redo() {
      past.redo();
      changed();
    },
    load(next) {
      const at = pending.indexOf(next);
      if (at >= 0) {
        pending = pending.slice(at + 1);
        return;
      }
      if (next === told) return;
      told = next;
      pending = [];
      past.put(decode(next));
      changed();
    },
    onChange(run) {
      listeners.add(run);
      return () => void listeners.delete(run);
    },
    destroy() {
      clearTimeout(timer);
      listeners.clear();
    },
  };
}
