import { useLayoutEffect, useRef } from 'react';
import type { Ref, RefObject } from 'react';
import { give, useLatest, useNode } from './ref';
import { forward, outline, same } from './same';

interface Handle<O> {
  set(options: O): unknown;
  destroy(): void;
}

interface Binding<E extends HTMLElement, W> {
  ref?: Ref<E> | undefined;
  api?: Ref<W> | undefined;
  listen?: ((el: E, signal: AbortSignal) => void) | undefined;
  rebuild?: string | undefined;
  stale?: ((widget: W) => boolean) | undefined;
}

interface Live<W> {
  readonly widget: W;
  readonly off: AbortController;
  readonly rebuild: string;
  given: object;
  shown: { ref: Ref<W> | undefined; clean(): void } | null;
}

const isEvent = (key: string) => key.startsWith('on');

export function useWidget<E extends HTMLElement, O extends object, W extends Handle<O>>(
  create: (el: E, options: O) => W | null,
  options: O,
  { ref, api, listen, rebuild = '', stale }: Binding<E, W>,
): [attach: (node: E) => () => void, widget: () => W | null] {
  const [node, attach] = useNode(ref);
  const live = useRef<Live<W> | null>(null);
  const latest = useLatest(options);

  const drop = (box: RefObject<Live<W> | null>) => {
    const old = box.current;
    if (!old) return;
    box.current = null;
    old.shown?.clean();
    old.off.abort();
    old.widget.destroy();
  };

  useLayoutEffect(() => {
    if (live.current && (live.current.rebuild !== rebuild || stale?.(live.current.widget))) drop(live);
    const wanted = () => forward(options, isEvent, () => latest.current);
    const given = outline(options, isEvent);
    if (!live.current) {
      const el = node.current!;
      const off = new AbortController();
      listen?.(el, off.signal);
      const widget = create(el, wanted());
      if (!widget) return off.abort();
      live.current = { widget, off, rebuild, given, shown: null };
    } else if (!same(live.current.given, given)) {
      live.current.widget.set(wanted());
      live.current.given = given;
    }
    const now = live.current;
    if (now.shown?.ref === api && now.shown) return;
    now.shown?.clean();
    now.shown = { ref: api, clean: give(api, now.widget) };
  });
  useLayoutEffect(() => () => drop(live), []);

  return [attach, () => live.current?.widget ?? null];
}
