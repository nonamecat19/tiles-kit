import { DestroyRef, DOCUMENT, ElementRef, afterRenderEffect, inject, signal } from '@angular/core';
import type { Signal } from '@angular/core';
import { createWidgetControl } from '@tiles-kit/binding';
import type { Expose, Handle, WidgetControl, WidgetInput } from '@tiles-kit/binding';

export const hostElement = <E extends HTMLElement = HTMLElement>(): E =>
  inject<ElementRef<E>>(ElementRef).nativeElement;

export function useSync(run: () => void, stop: () => void = () => {}, isOuter = false): void {
  afterRenderEffect(isOuter ? { mixedReadWrite: run } : { write: run });
  inject(DestroyRef).onDestroy(stop);
}

export function useTurn(): [turn: Signal<number>, recheck: () => void] {
  const turn = signal(0);
  return [turn.asReadonly(), () => turn.update((n) => n + 1)];
}

export function useReset(run: () => void): void {
  const el = hostElement<HTMLInputElement>();
  const page = inject(DOCUMENT);
  const hear = ({ target }: Event) => {
    if (target === (el.form ?? el.closest('form'))) setTimeout(run);
  };
  page.addEventListener('reset', hear);
  inject(DestroyRef).onDestroy(() => page.removeEventListener('reset', hear));
}

export function useApi<W>(): [api: Signal<W | null>, expose: Expose<W>] {
  const api = signal<W | null>(null);
  return [
    api.asReadonly(),
    (widget) => {
      api.set(widget);
      return () => api.set(null);
    },
  ];
}

export function useWidget<E extends HTMLElement, O extends object, W extends Handle<O>>(
  read: () => WidgetInput<E, O, W>,
  after: (widget: W | null) => void = () => {},
): WidgetControl<E, W> {
  const el = hostElement<E>();
  const control = createWidgetControl(read);
  useSync(
    () => {
      control.sync(el);
      after(control.widget);
    },
    () => control.destroy(),
  );
  return control;
}

export function listenLast<K extends keyof HTMLElementEventMap>(
  name: K,
  run: (event: HTMLElementEventMap[K]) => void,
): void {
  const el = hostElement();
  let isHeard = false;
  useSync(
    () => {
      if (!isHeard) el.addEventListener(name, run);
      isHeard = true;
    },
    () => el.removeEventListener(name, run),
  );
}
