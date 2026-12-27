import type { FloatPoint } from '@tiles-kit/components';
import { createGate } from '../gate';
import { createWidgetControl } from '../widget';
import type { WidgetShared } from '../widget';

export interface FloatApi {
  readonly element: HTMLElement;
  readonly isOpen: boolean;
  open(from?: Element | FloatPoint | null): void;
  close(): void;
}

interface FloatHandle<O> extends FloatApi {
  readonly trigger: HTMLButtonElement | null;
  set(options: O): unknown;
  destroy(): void;
}

export interface FloatInput extends WidgetShared<FloatApi> {
  id: string;
  hasTrigger: boolean;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
}

export interface FloatControl {
  sync(el: HTMLElement | null | undefined, turn?: number): void;
  destroy(): void;
}

export function createFloatControl<O extends object>(
  create: (el: HTMLElement, options: O) => FloatHandle<O>,
  options: O,
  read: () => FloatInput,
  recheck: () => void,
): FloatControl {
  const gate = createGate();

  const listen = (el: HTMLElement, signal: AbortSignal) =>
    el.addEventListener(
      'toggle',
      (event) => {
        if (event.target !== el) return;
        const now = (event as ToggleEvent).newState === 'open';
        const { open, onOpenChange } = read();
        if (open !== now) onOpenChange?.(now);
        recheck();
      },
      { signal },
    );

  const control = createWidgetControl<HTMLElement, O, FloatHandle<O>>(() => {
    const { id, hasTrigger, expose, mutable } = read();
    return {
      options,
      create,
      listen,
      expose,
      mutable,
      rebuild: `${id} ${hasTrigger}`,
      stale: ({ trigger }) => trigger !== null && !trigger.isConnected,
    };
  });

  return {
    sync(el, turn = 0) {
      control.sync(el);
      const now = control.widget;
      const { open } = read();
      if (!gate.isNew(el, open, turn) || !now || open === undefined || now.isOpen === open) return;
      if (open) now.open();
      else now.close();
    },
    destroy() {
      gate.reset();
      control.destroy();
    },
  };
}
