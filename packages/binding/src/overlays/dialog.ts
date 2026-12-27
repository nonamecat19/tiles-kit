import { dialog } from '@tiles-kit/components';
import type { Dialog, DialogOptions } from '@tiles-kit/components';
import { createGate } from '../gate';
import { createWidgetControl } from '../widget';
import type { WidgetShared } from '../widget';

export type DialogApi = Pick<Dialog, 'element' | 'isOpen' | 'close'>;

export interface DialogSubmitEvent extends SubmitEvent {
  readonly target: HTMLFormElement;
}

export interface DialogInput extends WidgetShared<DialogApi> {
  open: boolean;
  onClose?: ((value: string) => void) | undefined;
  onSubmit?: ((event: DialogSubmitEvent) => void) | undefined;
  dismiss?: boolean | undefined;
  locked?: boolean | undefined;
}

export interface DialogControl {
  sync(el: HTMLDialogElement | null | undefined, turn?: number): void;
  close(value?: string): void;
  destroy(): void;
}

export function createDialogControl(read: () => DialogInput, recheck: () => void): DialogControl {
  const gate = createGate();

  const listen = (el: HTMLDialogElement, signal: AbortSignal) => {
    el.addEventListener(
      'close',
      (event) => {
        if (event.target !== el || el.open || !read().open) return;
        read().onClose?.(el.returnValue);
        recheck();
      },
      { signal },
    );
    el.addEventListener(
      'submit',
      (event) => {
        if ((event.target as Element).parentElement === el) read().onSubmit?.(event as DialogSubmitEvent);
      },
      { signal, capture: true },
    );
  };

  const control = createWidgetControl<HTMLDialogElement, DialogOptions, Dialog>(() => {
    const { dismiss, locked, expose, mutable } = read();
    return { options: { dismiss, locked }, expose, mutable, listen, create: (el, options) => dialog(el, options) };
  });

  return {
    sync(el, turn = 0) {
      control.sync(el);
      const now = control.widget;
      const { open } = read();
      if (!gate.isNew(el, open, turn) || !now) return;
      if (!open) void now.close();
      else if (!now.isOpen) {
        const { activeElement, body } = now.element.ownerDocument;
        now.open(activeElement === body ? null : activeElement);
      }
    },
    close: (value) => void control.widget?.close(value),
    destroy() {
      gate.reset();
      control.destroy();
    },
  };
}
