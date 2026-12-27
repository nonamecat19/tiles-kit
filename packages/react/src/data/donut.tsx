import { useState } from 'react';
import type { ComponentProps, CSSProperties, ReactElement, ReactNode } from 'react';
import { donut, donutView } from '@tiles-kit/components';
import type { Donut as DonutWidget, DonutItem, DonutOptions, Scale } from '@tiles-kit/components';
import { useWidget } from '../binding/control';

export interface DonutProps<T extends DonutItem = DonutItem>
  extends Omit<ComponentProps<'figure'>, 'onSelect' | 'children'>, Omit<DonutOptions<T>, 'data' | 'label'> {
  data: readonly T[];
  label: ReactNode;
  scale?: Scale | undefined;
}

export function Donut<T extends DonutItem = DonutItem>({
  data,
  label,
  look = 'ring',
  format,
  locale,
  empty,
  center,
  legend = true,
  selected,
  onSelect,
  scale,
  ref,
  ...rest
}: DonutProps<T>): ReactElement {
  const [plot] = useState(() => {
    const view = donutView({ data, look, format, locale: locale ?? 'en', empty, selected });
    const paper = ({ slot, tone }: (typeof view.rows)[number]) => ({ 'data-slot': slot, 'data-tone': tone });
    return (
      <div data-part="plot">
        <div data-part="disc" data-empty={view.total > 0 ? undefined : ''}>
          {view.rows.map((row, i) =>
            row.fill || row.edge ? (
              <span
                key={i}
                data-part="arc"
                {...paper(row)}
                style={{ '--tk-fill': row.fill || undefined, '--tk-edge': row.edge } as CSSProperties}
              />
            ) : null,
          )}
          {view.total > 0 ? (
            look === 'ring' &&
            center && (
              <div data-part="center">
                {center.value && (
                  <span data-part="value" style={{ '--tk-n': [...center.value].length } as CSSProperties}>
                    {center.value}
                  </span>
                )}{' '}
                {center.label && <span data-part="label">{center.label}</span>}
              </div>
            )
          ) : (
            <div data-part="none">{empty ?? 'No data'}</div>
          )}
        </div>
        <ul role="list" data-part="legend">
          {view.rows.map((row, i) => (
            <li
              key={i}
              data-part="item"
              data-selected={i === selected ? '' : undefined}
              data-empty={row.to > row.from ? undefined : ''}
            >
              <span data-part="swatch" {...paper(row)} />
              <span data-part="label">{row.label}</span> <span data-part="value">{row.text}</span>{' '}
              <span data-part="share">{row.percent}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  });
  const [attach] = useWidget<HTMLElement, DonutOptions<T>, DonutWidget<T>>(
    (el, options) => donut(el, options),
    { data, look, format, locale, empty, center: center ?? null, legend, selected, onSelect },
    { ref },
  );

  return (
    <figure
      {...rest}
      data-tk="donut"
      data-look={look === 'pie' ? 'pie' : undefined}
      data-legend={legend ? undefined : 'off'}
      data-scale={scale}
      ref={attach}
    >
      <figcaption>{label}</figcaption>
      {plot}
    </figure>
  );
}
