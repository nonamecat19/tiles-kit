import { useLayoutEffect, useState } from 'react';
import type { ComponentProps, ReactElement, ReactNode, ToggleEvent } from 'react';
import { createDisclosureControl } from '@tiles-kit/binding';
import type { Scale, Tone } from '@tiles-kit/components';
import { useTurn } from '../binding/control';
import { useLatest, useNode } from '../binding/ref';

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
  const [turn, recheck] = useTurn();
  const latest = useLatest({ open, defaultOpen, onOpenChange });
  const [control] = useState(() => createDisclosureControl(() => latest.current, recheck));
  useLayoutEffect(() => control.sync(node.current, turn));
  const toggle = (event: ToggleEvent<HTMLDetailsElement>) => {
    if (event.target !== event.currentTarget) return;
    onToggle?.(event);
    control.toggled(event.currentTarget);
  };
  return (
    <details
      {...rest}
      open={open ?? control.isOpen}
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
