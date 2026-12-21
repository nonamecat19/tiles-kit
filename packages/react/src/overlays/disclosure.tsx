import { useLayoutEffect, useReducer, useRef } from 'react';
import type { ComponentProps, ReactElement, ReactNode, ToggleEvent } from 'react';
import type { Scale, Tone } from '@tile-kit/components';
import { useNode } from '../binding/ref';

export interface DisclosureProps extends Omit<ComponentProps<'details'>, 'title'> {
  title: ReactNode;
  icon?: ReactNode;
  note?: ReactNode;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  look?: 'cards' | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
}

export function Disclosure({
  title,
  icon,
  note,
  open,
  defaultOpen = false,
  onOpenChange,
  onToggle,
  look,
  tone,
  scale,
  ref,
  children,
  ...rest
}: DisclosureProps): ReactElement {
  const [node, attach] = useNode(ref);
  const last = useRef(open ?? defaultOpen);
  const [turn, recheck] = useReducer((n: number) => n + 1, 0);
  useLayoutEffect(() => {
    if (open === undefined || !node.current) return;
    last.current = open;
    if (node.current.open !== open) node.current.open = open;
  }, [open, turn]);
  const toggle = (event: ToggleEvent<HTMLDetailsElement>) => {
    if (event.target !== event.currentTarget) return;
    onToggle?.(event);
    const now = event.currentTarget.open;
    if (now === last.current) return;
    last.current = now;
    onOpenChange?.(now);
    recheck();
  };
  return (
    <details
      {...rest}
      open={open ?? last.current}
      onToggle={toggle}
      data-tk="disclosure"
      data-look={look}
      data-tone={tone}
      data-scale={scale}
      ref={attach}
    >
      <summary>
        {icon}
        <span data-part="title">{title}</span>
        {note != null && <span data-part="note">{note}</span>}
      </summary>
      <div data-part="body">{children}</div>
    </details>
  );
}
