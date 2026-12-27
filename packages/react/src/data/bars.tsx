import { useState } from 'react';
import type { ComponentProps, CSSProperties, ReactElement, ReactNode } from 'react';
import { barShares } from '@tiles-kit/binding';
import { bars } from '@tiles-kit/components';
import type { Bars as BarsWidget, BarsItem, BarsOptions, Scale } from '@tiles-kit/components';
import { useWidget } from '../binding/control';

export interface BarsProps<T extends BarsItem = BarsItem>
  extends Omit<ComponentProps<'figure'>, 'onSelect' | 'children'>, Omit<BarsOptions<T>, 'data' | 'label'> {
  data: readonly T[];
  label: ReactNode;
  scale?: Scale | undefined;
}

export function Bars<T extends BarsItem = BarsItem>({
  data,
  label,
  look = 'columns',
  format,
  short,
  labels,
  min,
  max,
  highlight,
  grid,
  mark,
  empty,
  locale,
  onSelect,
  scale,
  ref,
  ...rest
}: BarsProps<T>): ReactElement {
  const [plot] = useState(() => {
    const shares = barShares(data, max);
    return (
      <ul role="list" data-part="plot" style={{ '--tk-n': data.length } as CSSProperties}>
        {data.map((item, i) => (
          <li key={i} data-part="bar" style={{ '--tk-to': shares[i] } as CSSProperties}>
            <span data-part="label">{item.label}</span> <span data-part="value">{item.value}</span>
          </li>
        ))}
      </ul>
    );
  });
  const [attach] = useWidget<HTMLElement, BarsOptions<T>, BarsWidget<T>>(
    (el, options) => bars(el, options),
    { data, look, format, short, labels, min, max, highlight, grid, mark, empty, locale, onSelect },
    { ref },
  );

  return (
    <figure {...rest} data-tk="bars" data-look={look === 'rows' ? 'rows' : undefined} data-scale={scale} ref={attach}>
      <figcaption>{label}</figcaption>
      {plot}
    </figure>
  );
}
