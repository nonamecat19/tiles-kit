import { cloneElement, useId } from 'react';
import type { ComponentProps, HTMLAttributes, ReactElement, ReactNode } from 'react';
import { tooltip } from '@tiles-kit/components';
import type { Tone, TooltipOptions } from '@tiles-kit/components';
import { useWidget } from '../binding/control';

export interface TooltipProps extends Omit<ComponentProps<'span'>, 'children' | 'id'> {
  text: ReactNode;
  children: ReactElement<HTMLAttributes<HTMLElement>>;
  label?: boolean | undefined;
  side?: 'top' | 'bottom' | 'start' | 'end' | undefined;
  tone?: Tone | undefined;
  delay?: number | undefined;
}

export function Tooltip({
  text,
  children,
  label = false,
  side,
  tone,
  delay,
  ref,
  ...rest
}: TooltipProps): ReactElement {
  const id = useId();
  const name = label ? 'aria-labelledby' : 'aria-describedby';
  const [attach] = useWidget(
    (el: HTMLSpanElement, options: TooltipOptions) => tooltip(el, options),
    { label, delay },
    { ref, stale: ({ trigger }) => !trigger.isConnected },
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
