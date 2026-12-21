import { createContext, use, useId, useLayoutEffect, useReducer, useState } from 'react';
import type { ComponentProps, ReactElement, ReactNode, Ref } from 'react';
import { dialog } from '@tile-kit/components';
import type { Dialog as DialogWidget, DialogOptions, Scale, Tone } from '@tile-kit/components';
import { useLatest } from '../binding/ref';
import { useWidget } from '../binding/widget';
import { Button } from '../controls/button';
import type { ButtonProps } from '../controls/button';

const DialogContext = createContext<((value?: string) => void) | null>(null);

export type DialogApi = Pick<DialogWidget, 'element' | 'isOpen' | 'close'>;

export interface DialogSubmitEvent extends SubmitEvent {
  readonly target: HTMLFormElement;
}

export interface DialogProps extends Omit<ComponentProps<'dialog'>, 'open' | 'title' | 'onClose' | 'onSubmit'> {
  open: boolean;
  onClose: (value: string) => void;
  title?: ReactNode;
  actions?: ReactNode;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  side?: 'start' | 'end' | 'bottom' | undefined;
  closeLabel?: string | undefined;
  dismiss?: boolean | undefined;
  locked?: boolean | undefined;
  form?: boolean | undefined;
  onSubmit?: ((event: DialogSubmitEvent) => void) | undefined;
  api?: Ref<DialogApi> | undefined;
}

export function Dialog({
  open,
  onClose,
  title,
  actions,
  tone = 'c',
  scale,
  side,
  closeLabel,
  dismiss,
  locked,
  form = true,
  onSubmit,
  api,
  ref,
  children,
  ...rest
}: DialogProps): ReactElement {
  const id = useId();
  const latest = useLatest({ open, onClose, onSubmit });
  const [turn, recheck] = useReducer((n: number) => n + 1, 0);
  const [attach, widget] = useWidget<HTMLDialogElement, DialogOptions, DialogWidget>(
    (el, options) => dialog(el, options),
    { dismiss, locked },
    {
      ref,
      api: api as Ref<DialogWidget> | undefined,
      listen(el, signal) {
        el.addEventListener(
          'close',
          (event) => {
            if (event.target !== el || el.open || !latest.current.open) return;
            latest.current.onClose(el.returnValue);
            recheck();
          },
          { signal },
        );
        el.addEventListener(
          'submit',
          (event) => {
            if ((event.target as Element).parentElement === el) latest.current.onSubmit?.(event as DialogSubmitEvent);
          },
          { signal, capture: true },
        );
      },
    },
  );

  useLayoutEffect(() => {
    const now = widget();
    if (!now) return;
    if (!open) void now.close();
    else if (!now.isOpen) {
      const { activeElement, body } = now.element.ownerDocument;
      now.open(activeElement === body ? null : activeElement);
    }
  }, [open, turn]);

  const [close] = useState(() => (value?: string) => void widget()?.close(value));
  const heading = title != null && (
    <h2 data-part="title" id={`${id}-title`}>
      {title}
    </h2>
  );
  const inside = (
    <>
      {closeLabel === undefined ? (
        heading
      ) : (
        <div data-part="head">
          {heading}
          <DialogClose data-part="close" look="plain" scale="s" icon aria-label={closeLabel}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </DialogClose>
        </div>
      )}
      {children}
      {actions != null && <div data-part="actions">{actions}</div>}
    </>
  );
  return (
    <DialogContext value={close}>
      <dialog
        aria-labelledby={title != null && !rest['aria-label'] ? `${id}-title` : undefined}
        {...rest}
        data-tk="dialog"
        data-tone={tone}
        data-scale={scale}
        data-side={side}
        ref={attach}
      >
        {form ? (
          <form method="dialog" data-part="panel">
            {inside}
          </form>
        ) : (
          <div data-part="panel">{inside}</div>
        )}
      </dialog>
    </DialogContext>
  );
}

export interface DialogCloseProps extends Omit<ButtonProps, 'value' | 'type' | 'as'> {
  value?: string | undefined;
}

export function DialogClose({ value, onClick, look = 'line', ...rest }: DialogCloseProps): ReactElement {
  const close = use(DialogContext);
  return (
    <Button
      {...rest}
      look={look}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) close?.(value);
      }}
    />
  );
}
