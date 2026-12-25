import { ApplicationRef, inject, signal } from '@angular/core';
import type { Signal } from '@angular/core';

const page = globalThis as unknown as { log?: string[] };

export const log = (text: string) => void (page.log ??= []).push(text);

export function useScene<T extends object>(start: T): Signal<T> {
  const state = signal(start);
  const app = inject(ApplicationRef);
  Object.assign(globalThis, {
    set: (patch: Partial<T>) => {
      state.update((old) => ({ ...old, ...patch }));
      app.tick();
    },
  });
  return state.asReadonly();
}
