import type { ReactElement, ReactNode } from 'react';
import { popover } from '@tiles-kit/components';
import type { PopoverOptions, Scale } from '@tiles-kit/components';
import { useFloat } from './float';
import type { FloatApi, FloatProps } from './float';

export type PopoverApi = FloatApi;

export interface PopoverProps extends FloatProps {
  title?: ReactNode;
  scale?: Scale | undefined;
}

const create = (el: HTMLElement, options: PopoverOptions) => popover(el, options);

export function Popover({ title, scale, children, ...props }: PopoverProps): ReactElement {
  const [id, attach, trigger] = useFloat(create, {}, props);
  const { trigger: _, open, onOpenChange, side, align, tone = 'c', api, ref, ...rest } = props;
  return (
    <>
      {trigger}
      <div
        role="group"
        aria-labelledby={title != null && !rest['aria-label'] ? `${id}-title` : undefined}
        {...rest}
        id={id}
        popover="auto"
        data-tk="popover"
        data-side={side}
        data-align={align}
        data-tone={tone}
        data-scale={scale}
        ref={attach}
      >
        <div data-part="panel">
          {title != null && (
            <h2 data-part="title" id={`${id}-title`}>
              {title}
            </h2>
          )}
          {children}
        </div>
      </div>
    </>
  );
}
