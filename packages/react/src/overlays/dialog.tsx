import { createContext, use, useId } from 'react';
import type { ComponentProps, ReactElement, ReactNode, Ref } from 'react';
import { createDialogControl } from '@tiles-kit/binding';
import type { DialogApi, DialogSubmitEvent } from '@tiles-kit/binding';
import type { Scale, Tone } from '@tiles-kit/components';
import { useControl, useExpose, useTurn } from '../binding/control';
import { useLatest } from '../binding/ref';
import { Button } from '../controls/button';
import type { ButtonProps } from '../controls/button';
import { Glyph } from '../controls/glyph';

const DialogContext = createContext<((value?: string) => void) | null>(null);

export type { DialogApi, DialogSubmitEvent };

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
  const [turn, recheck] = useTurn();
  const expose = useExpose(api);
  const latest = useLatest({ open, onClose, onSubmit, dismiss, locked, expose });
  const [attach, { close }] = useControl(ref, () => createDialogControl(() => latest.current, recheck), turn);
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
            <Glyph name="clear" />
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
