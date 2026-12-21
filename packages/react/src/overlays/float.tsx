import { cloneElement, useId, useLayoutEffect, useReducer } from 'react';
import type { ComponentProps, ReactElement, Ref } from 'react';
import type { FloatPoint, Tone } from '@tile-kit/components';
import { useLatest } from '../binding/ref';
import { useWidget } from '../binding/widget';

export interface FloatApi {
  readonly element: HTMLElement;
  readonly isOpen: boolean;
  open(from?: Element | FloatPoint | null): void;
  close(): void;
}

export interface FloatProps extends Omit<ComponentProps<'div'>, 'title' | 'popover'> {
  trigger?: ReactElement<ComponentProps<'button'>> | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  side?: 'top' | 'bottom' | 'start' | 'end' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  tone?: Tone | undefined;
  api?: Ref<FloatApi> | undefined;
}

interface Handle<O> extends FloatApi {
  readonly trigger: HTMLButtonElement | null;
  set(options: O): unknown;
  destroy(): void;
}

export function useFloat<O extends object>(
  create: (el: HTMLElement, options: O) => Handle<O>,
  options: O,
  { trigger, open, onOpenChange, api, ref, id }: FloatProps,
): [id: string, attach: (node: HTMLDivElement) => () => void, trigger: ReactElement | undefined] {
  const own = useId();
  const name = id ?? own;
  const latest = useLatest({ open, onOpenChange });
  const [turn, recheck] = useReducer((n: number) => n + 1, 0);
  const [attach, widget] = useWidget<HTMLDivElement, O, Handle<O>>(create, options, {
    ref,
    api: api as Ref<Handle<O>> | undefined,
    rebuild: `${name} ${trigger !== undefined}`,
    stale: (now) => now.trigger !== null && !now.trigger.isConnected,
    listen: (el, signal) =>
      el.addEventListener(
        'toggle',
        (event) => {
          if (event.target !== el) return;
          const now = (event as ToggleEvent).newState === 'open';
          if (latest.current.open !== now) latest.current.onOpenChange?.(now);
          recheck();
        },
        { signal },
      ),
  });
  useLayoutEffect(() => {
    const now = widget();
    if (!now || open === undefined || now.isOpen === open) return;
    if (open) now.open();
    else now.close();
  }, [open, turn]);
  return [name, attach, trigger && cloneElement(trigger, { popoverTarget: name })];
}
