import { useId, useState } from 'react';
import type { ComponentProps, CSSProperties, ReactElement } from 'react';
import type { Scale } from '@tile-kit/components';
import { useIds, useLabel } from './fields';

export interface RatingProps extends Omit<ComponentProps<'div'>, 'children' | 'defaultValue' | 'onChange'> {
  value?: number | undefined;
  defaultValue?: number | undefined;
  onValueChange?: ((value: number) => void) | undefined;
  max?: number | undefined;
  name?: string | undefined;
  empty?: string | undefined;
  words?: ((value: number, max: number) => string) | undefined;
  readOnly?: boolean | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  scale?: Scale | undefined;
}

const describe = (value: number, max: number) => `${value} of ${max}`;

export function Rating({
  value,
  defaultValue = 0,
  onValueChange,
  max = 5,
  name,
  empty,
  words = describe,
  readOnly = false,
  required,
  disabled,
  scale,
  id,
  'aria-describedby': describedBy,
  style,
  ...rest
}: RatingProps): ReactElement {
  const own = useId();
  const { inField: _, ...ids } = useIds(id, describedBy);
  const label = useLabel();
  const [first] = useState(defaultValue);
  const steps = Array.from({ length: max }, (_, i) => i + 1);

  if (readOnly) {
    const now = value ?? first;
    return (
      <div
        aria-label={words(now, max)}
        {...rest}
        {...ids}
        role="img"
        data-tk="rating"
        data-scale={scale}
        style={{ '--tk-rating': now, ...style } as CSSProperties}
      >
        {steps.map((step) => (
          <span key={step} data-part="star" />
        ))}
      </div>
    );
  }

  const star = (step: number, text: string) => (
    <input
      key={step}
      type="radio"
      data-part={step ? undefined : 'none'}
      name={name ?? own}
      value={step}
      aria-label={text}
      required={required}
      disabled={disabled}
      {...(value === undefined ? { defaultChecked: step === first } : { checked: step === value })}
      onChange={() => onValueChange?.(step)}
    />
  );
  return (
    <div aria-label={label} {...rest} {...ids} role="radiogroup" data-tk="rating" data-scale={scale} style={style}>
      {empty !== undefined && star(0, empty)}
      {steps.map((step) => star(step, words(step, max)))}
    </div>
  );
}
