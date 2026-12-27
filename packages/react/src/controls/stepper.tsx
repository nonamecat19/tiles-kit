import type { ChangeEvent, ComponentProps, ReactElement } from 'react';
import { stepper } from '@tiles-kit/components';
import type { Scale } from '@tiles-kit/components';
import { useWidget } from '../binding/control';
import { Button } from './button';
import { useIds } from './fields';
import { Glyph } from './glyph';

export interface StepperProps extends Omit<
  ComponentProps<'input'>,
  'type' | 'value' | 'defaultValue' | 'min' | 'max' | 'step'
> {
  value?: number | null | undefined;
  defaultValue?: number | undefined;
  onValueChange?: ((value: number | null) => void) | undefined;
  min?: number | undefined;
  max?: number | undefined;
  step?: number | 'any' | undefined;
  scale?: Scale | undefined;
  words?: { less?: string | undefined; more?: string | undefined } | undefined;
}

export function Stepper({
  value,
  defaultValue,
  onValueChange,
  onChange,
  scale,
  words,
  id,
  'aria-describedby': describedBy,
  className,
  style,
  ref,
  ...rest
}: StepperProps): ReactElement {
  const { inField: _, ...ids } = useIds(id, describedBy);
  const [attach] = useWidget((el: HTMLSpanElement, options: object) => stepper(el, options), {}, {});
  const change = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.currentTarget.valueAsNumber;
    onChange?.(event);
    onValueChange?.(Number.isNaN(next) ? null : next);
  };

  return (
    <span data-tk="stepper" data-part="box" data-scale={scale} className={className} style={style} ref={attach}>
      <Button data-part="less" look="plain" icon tabIndex={-1} aria-label={words?.less ?? 'Decrease'}>
        <Glyph name="less" />
      </Button>
      <input
        {...rest}
        {...ids}
        type="number"
        {...(value === undefined ? { defaultValue } : { value: value ?? '' })}
        onChange={change}
        data-tk="input"
        data-scale={scale}
        ref={ref}
      />
      <Button data-part="more" look="plain" icon tabIndex={-1} aria-label={words?.more ?? 'Increase'}>
        <Glyph name="more" />
      </Button>
    </span>
  );
}
