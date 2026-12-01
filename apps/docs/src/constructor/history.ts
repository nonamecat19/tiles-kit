export interface History<T> {
  readonly now: T;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  put(value: T, group?: string): void;
  close(): void;
  undo(): void;
  redo(): void;
}

export function history<T>(first: T, limit = 200): History<T> {
  let list: T[] = [first];
  let at = 0;
  let open: string | undefined;
  return {
    get now() {
      return list[at]!;
    },
    get canUndo() {
      return at > 0;
    },
    get canRedo() {
      return at < list.length - 1;
    },
    put(value, group) {
      if (group !== undefined && group === open && at > 0 && at === list.length - 1) list[at] = value;
      else {
        list = [...list.slice(0, at + 1), value].slice(-limit);
        at = list.length - 1;
      }
      open = group;
    },
    close() {
      open = undefined;
    },
    undo() {
      if (at > 0) at--;
      open = undefined;
    },
    redo() {
      if (at < list.length - 1) at++;
      open = undefined;
    },
  };
}
