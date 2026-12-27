import { untrack } from 'svelte';
import { createWidgetControl, snapshot } from '@tiles-kit/binding';
import type { Handle, WidgetControl, WidgetInput } from '@tiles-kit/binding';

export interface Turn {
  readonly now: number;
  next(): void;
}

export function createTurn(): Turn {
  let turn = $state(0);
  return {
    get now() {
      return turn;
    },
    next: () => untrack(() => void turn++),
  };
}

export function touch(value: unknown, depth?: number): void {
  snapshot(value, depth);
}

export function follow(track: () => void, sync: () => void, destroy?: () => void): void {
  $effect(() => {
    track();
    untrack(sync);
  });
  $effect(() => destroy);
}

export function useWidget<E extends HTMLElement, O extends object, W extends Handle<O>>(
  node: () => E | undefined,
  create: (el: E, options: O) => W | null,
  options: () => O,
  {
    rebuild,
    stale,
    track,
    synced,
  }: Pick<WidgetInput<E, O, W>, 'stale'> & {
    rebuild?: () => string;
    track?: () => void;
    synced?: (widget: W) => void;
  } = {},
): WidgetControl<E, W> {
  const control = createWidgetControl<E, O, W>(() => ({
    create,
    options: options(),
    rebuild: rebuild?.(),
    stale,
    mutable: true,
  }));
  follow(
    () => {
      node();
      touch(options());
      rebuild?.();
      track?.();
    },
    () => {
      control.sync(node());
      if (control.widget) synced?.(control.widget);
    },
    control.destroy,
  );
  return control;
}
