import { forward, outline, same, snapshot } from './same';

export interface Handle<O> {
  set(options: O): unknown;
  destroy(): void;
}

export type Expose<W> = (widget: W) => () => void;

export interface WidgetShared<W> {
  expose?: Expose<W> | undefined;
  mutable?: boolean | undefined;
}

export interface WidgetInput<E extends HTMLElement, O extends object, W extends Handle<O>> extends WidgetShared<W> {
  options: O;
  create: (el: E, options: O) => W | null;
  listen?: ((el: E, signal: AbortSignal) => void) | undefined;
  rebuild?: string | undefined;
  stale?: ((widget: W) => boolean) | undefined;
}

export interface WidgetControl<E extends HTMLElement, W> {
  readonly widget: W | null;
  sync(el: E | null | undefined): void;
  destroy(): void;
}

interface Live<E, W> {
  readonly el: E;
  readonly widget: W;
  readonly off: AbortController;
  readonly rebuild: string;
  given: unknown;
  shown: { expose: Expose<W> | undefined; clean: (() => void) | undefined } | null;
}

const isEvent = (key: string) => key.startsWith('on');

export function createWidgetControl<E extends HTMLElement, O extends object, W extends Handle<O>>(
  read: () => WidgetInput<E, O, W>,
): WidgetControl<E, W> {
  let live: Live<E, W> | null = null;

  const destroy = () => {
    const old = live;
    if (!old) return;
    live = null;
    old.shown?.clean?.();
    old.off.abort();
    old.widget.destroy();
  };

  const make = (el: E, options: O, input: WidgetInput<E, O, W>, given: unknown): Live<E, W> | null => {
    const off = new AbortController();
    try {
      input.listen?.(el, off.signal);
      const widget = input.create(el, options);
      if (widget) return { el, widget, off, rebuild: input.rebuild ?? '', given, shown: null };
    } catch (error) {
      off.abort();
      throw error;
    }
    off.abort();
    return null;
  };

  return {
    get widget() {
      return live?.widget ?? null;
    },
    sync(el) {
      const input = read();
      const { options, expose, mutable, rebuild = '', stale } = input;
      if (live && (live.el !== el || live.rebuild !== rebuild || stale?.(live.widget))) destroy();
      if (!el) return;
      const wanted = forward(options, isEvent, () => read().options);
      const flat = outline(options, isEvent);
      const given = mutable ? snapshot(flat) : flat;
      if (!live) live = make(el, wanted, input, given);
      else if (!same(live.given, given)) {
        live.widget.set(wanted);
        live.given = given;
      }
      if (!live || (live.shown && live.shown.expose === expose)) return;
      live.shown?.clean?.();
      live.shown = { expose, clean: expose?.(live.widget) };
    },
    destroy,
  };
}
