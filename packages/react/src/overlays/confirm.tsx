import { useId } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Button } from '../controls/button';
import { Glyph } from '../controls/glyph';
import { Dialog, DialogClose } from './dialog';
import type { DialogProps } from './dialog';

export interface ConfirmProps extends Omit<
  DialogProps,
  'onClose' | 'onSubmit' | 'actions' | 'dismiss' | 'locked' | 'form' | 'side' | 'closeLabel' | 'title'
> {
  title: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: ReactNode;
  cancelLabel?: ReactNode;
  danger?: boolean | undefined;
  busy?: boolean | undefined;
}

export function Confirm({
  onConfirm,
  onCancel,
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  danger = false,
  busy = false,
  scale = 's',
  children,
  ...rest
}: ConfirmProps): ReactElement {
  const id = useId();
  return (
    <Dialog
      role="alertdialog"
      aria-describedby={children != null ? id : undefined}
      {...rest}
      scale={scale}
      form={false}
      dismiss={false}
      locked={busy}
      onClose={onCancel}
      actions={
        <>
          <DialogClose aria-disabled={busy || undefined} onClick={(event) => busy && event.preventDefault()}>
            {cancelLabel}
          </DialogClose>
          <Button kind={danger ? 'error' : undefined} busy={busy} onClick={() => !busy && onConfirm()}>
            {danger && <Glyph name="danger" />}
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children != null && (
        <div data-part="text" id={id}>
          {children}
        </div>
      )}
    </Dialog>
  );
}
