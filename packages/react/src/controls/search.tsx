import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { search } from '@tiles-kit/components';
import type { Scale, SearchOptions } from '@tiles-kit/components';
import { useWidget } from '../binding/control';
import { Button } from './button';
import { useIds } from './fields';
import { Glyph } from './glyph';

export interface SearchProps extends Omit<ComponentProps<'input'>, 'type'> {
  onClear?: (() => void) | undefined;
  clearLabel?: string | undefined;
  icon?: ReactNode;
  scale?: Scale | undefined;
}

export function Search({
  onClear,
  clearLabel = 'Clear',
  icon = <Glyph name="search" />,
  scale,
  id,
  'aria-describedby': describedBy,
  className,
  style,
  ...rest
}: SearchProps): ReactElement {
  const { inField: _, ...ids } = useIds(id, describedBy);
  const [attach] = useWidget((el: HTMLSpanElement, options: SearchOptions) => search(el, options), { onClear }, {});

  return (
    <span data-tk="search" data-part="box" data-scale={scale} className={className} style={style} ref={attach}>
      {icon}
      <input {...rest} {...ids} type="search" data-tk="input" data-scale={scale} />
      <Button data-part="clear" look="plain" icon aria-label={clearLabel}>
        <Glyph name="clear" />
      </Button>
    </span>
  );
}
