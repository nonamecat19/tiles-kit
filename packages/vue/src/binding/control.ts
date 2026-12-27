import { onActivated, onBeforeUnmount, onDeactivated, onMounted, onUpdated, ref, shallowRef } from 'vue';
import type { Ref, ShallowRef } from 'vue';
import { createWidgetControl, snapshot } from '@tiles-kit/binding';
import type { Expose, Handle, WidgetControl, WidgetInput } from '@tiles-kit/binding';

interface Synced<E> {
  sync(el: E | null, turn?: number): void;
  destroy(): void;
}

export const follow = (...values: readonly unknown[]): void => void snapshot(values, 5);

export function useTurn(): [turn: Ref<number>, recheck: () => void] {
  const turn = ref(0);
  return [turn, () => void turn.value++];
}

export function useDrawn(run: () => void): void {
  onMounted(run);
  onUpdated(run);
}

export function useControl<E>(control: Synced<E>, node: Readonly<Ref<E | null>>, turn?: Readonly<Ref<number>>): void {
  useDrawn(() => control.sync(node.value, turn?.value));
  onBeforeUnmount(() => control.destroy());
}

export function useLayer<E>(control: Synced<E>, node: Readonly<Ref<E | null>>, turn: Readonly<Ref<number>>): void {
  let isAway = false;
  const sync = () => {
    if (!isAway) control.sync(node.value, turn.value);
  };
  useDrawn(sync);
  onDeactivated(() => {
    isAway = true;
    control.destroy();
  });
  onActivated(() => {
    isAway = false;
    sync();
  });
  onBeforeUnmount(() => control.destroy());
}

export function useWidget<E extends HTMLElement, O extends object, W extends Handle<O>>(
  create: (el: E, options: O) => W | null,
  options: () => O,
  extra: () => Pick<WidgetInput<E, O, W>, 'rebuild' | 'stale'> = () => ({}),
): [node: ShallowRef<E | null>, control: WidgetControl<E, W>] {
  const node = shallowRef(null) as ShallowRef<E | null>;
  const control = createWidgetControl<E, O, W>(() => ({ create, options: options(), mutable: true, ...extra() }));
  useControl(control, node);
  return [node, control];
}

export function useExpose<W>(): [held: { current: W | null }, expose: Expose<W>] {
  const held: { current: W | null } = { current: null };
  return [
    held,
    (widget) => {
      held.current = widget;
      return () => {
        held.current = null;
      };
    },
  ];
}

export function handle<W extends object>(names: readonly (keyof W)[], read: () => W | null | undefined): W {
  const out = {};
  for (const name of names)
    Object.defineProperty(out, name, {
      enumerable: true,
      get() {
        const live = read();
        const value = live?.[name];
        return typeof value === 'function' ? value.bind(live) : value;
      },
    });
  return out as W;
}

export const elementOf = <E extends HTMLElement>(node: Readonly<Ref<E | null>>): { readonly element: E } =>
  handle<{ readonly element: E }>(['element'], () => (node.value ? { element: node.value } : null));
