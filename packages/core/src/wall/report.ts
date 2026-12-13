import type { WallError, WallEvents } from './contract';

export type ErrorGroup = 'markup' | 'settings' | 'plan' | 'open';

export interface Reporter {
  emit<K extends keyof WallEvents>(name: K, detail: WallEvents[K]['detail'], cancelable?: boolean): boolean;
  settle(group: ErrorGroup, errors: readonly WallError[]): void;
  stop(): void;
}

const keyOf = ({ code, message }: WallError) => `${code} ${message}`;

export function createReporter(el: HTMLElement): Reporter {
  const active = new Map<ErrorGroup, ReadonlySet<string>>();
  let stopped = false;

  const emit: Reporter['emit'] = (name, detail, cancelable = false) =>
    !stopped && el.dispatchEvent(new CustomEvent(name, { detail, cancelable }));

  return {
    emit,
    settle(group, errors) {
      const before = active.get(group);
      if (!errors.length && !before?.size) return;
      active.set(group, new Set(errors.map(keyOf)));
      for (const error of errors)
        if (!before?.has(keyOf(error)) && emit('tk-error', { error }, true)) console.warn(error.message);
    },
    stop() {
      stopped = true;
    },
  };
}
