import { useId, useLayoutEffect, useRef } from 'react';
import type { ComponentProps, CSSProperties, FormEvent, ReactElement } from 'react';
import { range, rangeView } from '@tiles-kit/components';
import type { Range as RangeWidget, RangeOptions, Scale } from '@tiles-kit/components';
import { useWidget } from '../binding/control';
import { useIds, useLabel } from './fields';

export type RangeValue = readonly [low: number, high: number];

export interface RangeProps
  extends Omit<ComponentProps<'div'>, 'children' | 'defaultValue' | 'onChange'>, RangeOptions {
  value?: RangeValue | undefined;
  defaultValue?: RangeValue | undefined;
  onValueChange?: ((value: [low: number, high: number]) => void) | undefined;
  min?: number | undefined;
  max?: number | undefined;
  step?: number | 'any' | undefined;
  name?: string | readonly [low: string, high: string] | undefined;
  labels?: readonly [low: string, high: string] | undefined;
  disabled?: boolean | undefined;
  scale?: Scale | undefined;
}

export function Range({
  value,
  defaultValue,
  onValueChange,
  min = 0,
  max = 100,
  step,
  gap,
  format,
  text,
  name,
  labels = ['From', 'To'],
  disabled,
  scale,
  id,
  'aria-describedby': describedBy,
  style,
  ref,
  ...rest
}: RangeProps): ReactElement {
  const own = useId();
  const { inField, id: base = own, 'aria-describedby': described } = useIds(id, describedBy);
  const label = useLabel();
  const inputs = useRef<HTMLInputElement[]>([]);
  const first = useRef(defaultValue ?? ([min, max] as const)).current;
  const view = rangeView({ value: value ?? first, min, max, format, text });
  const [attach, widget] = useWidget<HTMLDivElement, RangeOptions, RangeWidget>(
    (el, options) => {
      inputs.current = [...el.querySelectorAll('input')];
      return range(el, options);
    },
    { gap, format, text },
    { ref, rebuild: String(inField) },
  );
  useLayoutEffect(() => void widget()?.refresh());

  const change = (_: FormEvent<HTMLInputElement>) => {
    const [low, high] = inputs.current;
    if (low && high) onValueChange?.([low.valueAsNumber, high.valueAsNumber]);
  };
  const names = typeof name === 'string' ? [name, name] : name;

  return (
    <>
      {inField && (
        <output data-part="value" htmlFor={`${base} ${base}-to`}>
          {view.text}
        </output>
      )}
      <div
        role="group"
        aria-label={label}
        aria-describedby={described}
        {...rest}
        data-tk="range"
        style={
          {
            '--_lo': Math.min(...view.shares),
            '--_hi': Math.max(...view.shares),
            ...style,
          } as CSSProperties
        }
        ref={attach}
      >
        {([0, 1] as const).map((i) => (
          <input
            key={i}
            id={i ? `${base}-to` : base}
            type="range"
            aria-label={labels[i]}
            aria-valuetext={format ? view.texts[i] : undefined}
            name={names?.[i]}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            {...(value === undefined ? { defaultValue: first[i] } : { value: value[i] })}
            onChange={change}
            data-tk="slider"
            data-scale={scale}
            style={{ '--_v': view.shares[i] } as CSSProperties}
          />
        ))}
      </div>
    </>
  );
}
