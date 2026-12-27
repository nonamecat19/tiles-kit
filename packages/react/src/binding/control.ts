import { useLayoutEffect, useMemo, useReducer, useState } from 'react';
import type { Ref } from 'react';
import { createWidgetControl } from '@tiles-kit/binding';
import type { Expose, Handle, WidgetInput } from '@tiles-kit/binding';
import { give, useLatest, useNode } from './ref';

interface Control<E> {
  sync(el: E | null, turn?: number): void;
  destroy(): void;
}

export const useTurn = (): [turn: number, recheck: () => void] => useReducer((n: number) => n + 1, 0);

export const useExpose = <W>(api: Ref<W> | undefined): Expose<W> | undefined =>
  useMemo(() => (api ? (widget: W) => give(api, widget) : undefined), [api]);

export function useControl<E extends HTMLElement, C extends Control<E>>(
  ref: Ref<E> | undefined,
  make: () => C,
  turn = 0,
): [attach: (node: E) => () => void, control: C] {
  const [node, attach] = useNode(ref);
  const [control] = useState(make);
  useLayoutEffect(() => control.sync(node.current, turn));
  useLayoutEffect(() => () => control.destroy(), []);
  return [attach, control];
}

export function useWidget<E extends HTMLElement, O extends object, W extends Handle<O>>(
  create: (el: E, options: O) => W | null,
  options: O,
  { ref, ...rest }: { ref?: Ref<E> | undefined } & Pick<WidgetInput<E, O, W>, 'rebuild' | 'stale'>,
): [attach: (node: E) => () => void, widget: () => W | null] {
  const latest = useLatest({ create, options, ...rest });
  const [attach, control] = useControl(ref, () => createWidgetControl(() => latest.current));
  return [attach, () => control.widget];
}
