import { cloneElement, createContext, use, useId, useMemo, useRef } from 'react';
import type { ComponentProps, HTMLAttributes, ReactElement, ReactNode, Ref } from 'react';
import { dialog, notifications, tooltip } from '@tiles-kit/components';
import type {
  Dialog as DialogApi,
  NotificationHandle,
  NotificationMessage,
  Notifications as NotificationsApi,
  NotificationsOptions,
  Tooltip as TooltipApi,
} from '@tiles-kit/components';
import { Button } from './controls';
import type { ButtonProps } from './controls';
import type { Scale, Tone } from './theme';
import { same, useApi, useBrowserEffect, useLatest, useNode } from './use';

const DialogContext = createContext<((value?: string) => void) | null>(null);

export interface DialogProps extends Omit<ComponentProps<'dialog'>, 'open' | 'title' | 'onClose' | 'onSubmit'> {
  open: boolean;
  onClose: (value: string) => void;
  title?: ReactNode;
  actions?: ReactNode;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  dismiss?: boolean | undefined;
  form?: boolean | undefined;
  onSubmit?: ((event: SubmitEvent) => void) | undefined;
  api?: Ref<DialogApi> | undefined;
}

export function Dialog({
  open,
  onClose,
  title,
  actions,
  tone = 'c',
  scale,
  dismiss = true,
  form = true,
  onSubmit,
  api: outer,
  ref,
  children,
  ...rest
}: DialogProps) {
  const id = useId();
  const [node, attach] = useNode<HTMLDialogElement>(ref);
  const api = useRef<DialogApi | null>(null);
  const latest = useLatest({ open, onClose, onSubmit });

  useBrowserEffect(() => {
    const el = node.current!;
    const off = new AbortController();
    const created = dialog(el, { dismiss });
    api.current = created;
    el.addEventListener(
      'close',
      (event) => {
        if (event.target === el && latest.current.open) latest.current.onClose(el.returnValue);
      },
      { signal: off.signal },
    );
    el.addEventListener(
      'submit',
      (event) => {
        if ((event.target as Element).parentElement === el) latest.current.onSubmit?.(event);
      },
      { signal: off.signal, capture: true },
    );
    return () => {
      off.abort();
      created.destroy();
      api.current = null;
    };
  }, [dismiss]);

  useBrowserEffect(() => {
    const el = node.current!;
    if (open) {
      const from = el.ownerDocument.activeElement;
      el.returnValue = '';
      api.current?.open(from === el.ownerDocument.body ? null : from);
    } else void api.current?.close();
  }, [open, dismiss]);

  useApi(outer, () => api.current, [dismiss]);

  const close = useMemo(() => (value?: string) => void api.current?.close(value), []);
  const inside = (
    <>
      {title != null && (
        <h2 data-part="title" id={`${id}-title`}>
          {title}
        </h2>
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

export interface DialogCloseProps extends Omit<ButtonProps, 'value' | 'type'> {
  value?: string | undefined;
}

export function DialogClose({ value, onClick, look = 'line', ...rest }: DialogCloseProps) {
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

export interface TooltipProps extends Omit<ComponentProps<'span'>, 'children' | 'id'> {
  text: ReactNode;
  children: ReactElement<HTMLAttributes<HTMLElement>>;
  label?: boolean | undefined;
  side?: 'top' | 'bottom' | 'start' | 'end' | undefined;
  tone?: Tone | undefined;
  delay?: number | undefined;
}

export function Tooltip({ text, children, label = false, side, tone, delay, ref, ...rest }: TooltipProps) {
  const id = useId();
  const [node, attach] = useNode<HTMLSpanElement>(ref);
  const api = useRef<TooltipApi | null>(null);
  const used = useRef<unknown>(null);
  const name = label ? 'aria-labelledby' : 'aria-describedby';

  useBrowserEffect(() => {
    const options = { label, delay };
    if (api.current?.trigger.isConnected && same(used.current, options)) return;
    api.current?.destroy();
    used.current = options;
    api.current = tooltip(node.current!, { label, ...(delay === undefined ? {} : { delay }) });
  });
  useBrowserEffect(
    () => () => {
      api.current?.destroy();
      api.current = null;
    },
    [],
  );

  return (
    <>
      {cloneElement(children, { [name]: [children.props[name], id].filter(Boolean).join(' ') })}
      <span
        {...rest}
        id={id}
        data-tk="tooltip"
        data-side={side}
        data-tone={tone}
        role="tooltip"
        popover="manual"
        ref={attach}
      >
        {text}
      </span>
    </>
  );
}

export interface Notify {
  show(message: NotificationMessage): NotificationHandle;
  clear(): void;
  focus(): void;
}

const NotifyContext = createContext<Notify | null>(null);

export interface NotificationsProps extends Omit<NotificationsOptions, 'root'> {
  children?: ReactNode;
}

export function Notifications({ children, ...options }: NotificationsProps) {
  const node = useRef<HTMLSpanElement>(null);
  const api = useRef<NotificationsApi | null>(null);
  const given = useRef<Omit<NotificationsOptions, 'root'>>(options);
  given.current = same(given.current, options) ? given.current : options;
  const stable = given.current;
  const latest = useLatest(stable);

  const notify = useMemo<Notify>(() => {
    const get = () => {
      if (api.current) return api.current;
      if (!node.current)
        throw new Error('tiles-kit: show notifications from an event handler or an effect, not while rendering');
      const root = node.current.closest<HTMLElement>('[data-theme]') ?? node.current.ownerDocument.body;
      return (api.current = notifications({ ...latest.current, root }));
    };
    return {
      show: (message) => get().show(message),
      clear: () => api.current?.clear(),
      focus: () => api.current?.focus(),
    };
  }, []);

  useBrowserEffect(
    () => () => {
      api.current?.destroy();
      api.current = null;
    },
    [stable],
  );

  return (
    <NotifyContext value={notify}>
      {children}
      <span hidden ref={node} />
    </NotifyContext>
  );
}

export function useNotifications(): Notify {
  const notify = use(NotifyContext);
  if (!notify) throw new Error('tiles-kit: useNotifications() needs <Notifications> above it');
  return notify;
}
