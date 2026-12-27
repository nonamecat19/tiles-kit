import { createContext, use, useId, useLayoutEffect } from 'react';
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import type { Scale } from '@tiles-kit/components';
import { useNode } from '../binding/ref';

export interface ToggleProps extends Omit<ComponentProps<'input'>, 'type'> {
  scale?: Scale | undefined;
}
export type ToggleText = { children: ReactNode; hint?: ReactNode } | { children?: undefined; hint?: undefined };
export type RadioProps = Omit<ToggleProps, 'children'> & ToggleText;
export type SwitchProps = RadioProps;
export type CheckboxProps = RadioProps & { indeterminate?: boolean | undefined };

const InvalidContext = createContext(false);
const useInvalid = (own: ToggleProps['aria-invalid']) => {
  const isAround = use(InvalidContext);
  return own ?? (isAround || undefined);
};

interface RowProps {
  text: ReactNode;
  hint: ReactNode;
  scale: Scale | undefined;
  last?: boolean;
  children: ReactElement;
}

function Row({ text, hint, scale, last = false, children }: RowProps): ReactElement {
  if (text == null) return children;
  return (
    <label data-tk="choice" data-scale={scale}>
      {!last && children}
      <span>{text}</span>
      {hint != null && <span data-part="hint">{hint}</span>}
      {last && children}
    </label>
  );
}

export function Checkbox({ scale, hint, indeterminate = false, children, ref, ...rest }: CheckboxProps): ReactElement {
  const [node, attach] = useNode<HTMLInputElement>(ref);
  useLayoutEffect(() => {
    node.current!.indeterminate = indeterminate;
  }, [indeterminate, rest.checked]);
  const invalid = useInvalid(rest['aria-invalid']);
  return (
    <Row text={children} hint={hint} scale={scale}>
      <input {...rest} aria-invalid={invalid} type="checkbox" data-tk="checkbox" data-scale={scale} ref={attach} />
    </Row>
  );
}

export function Radio({ scale, hint, children, ...rest }: RadioProps): ReactElement {
  const invalid = useInvalid(rest['aria-invalid']);
  return (
    <Row text={children} hint={hint} scale={scale}>
      <input {...rest} aria-invalid={invalid} type="radio" data-tk="radio" data-scale={scale} />
    </Row>
  );
}

export function Switch({ scale, hint, children, ...rest }: SwitchProps): ReactElement {
  return (
    <Row text={children} hint={hint} scale={scale} last>
      <input {...rest} type="checkbox" role="switch" data-tk="switch" data-scale={scale} />
    </Row>
  );
}

export interface ChoicesProps extends ComponentProps<'fieldset'> {
  legend: ReactNode;
  hideLegend?: boolean | undefined;
  look?: 'segments' | undefined;
  scale?: Scale | undefined;
  wide?: boolean | undefined;
  hint?: ReactNode;
  error?: ReactNode;
  message?: ReactNode;
}

export function Choices({
  legend,
  hideLegend = false,
  look,
  scale,
  wide = false,
  hint,
  error,
  message,
  children,
  ...rest
}: ChoicesProps): ReactElement {
  const id = useId();
  const described = [hint != null && `${id}-hint`, (error ?? message) != null && `${id}-error`]
    .filter(Boolean)
    .join(' ');
  return (
    <fieldset aria-describedby={described || undefined} {...rest} data-tk="choices">
      <legend data-part={hideLegend ? 'say' : undefined}>{legend}</legend>
      {hint != null && (
        <p data-part="hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      <InvalidContext value={error != null}>
        {look === 'segments' ? (
          <div data-part="segments" data-scale={scale} data-wide={wide ? '' : undefined}>
            {children}
          </div>
        ) : (
          children
        )}
      </InvalidContext>
      {(error ?? message) != null && (
        <p data-part="error" id={`${id}-error`}>
          {error ?? message}
        </p>
      )}
    </fieldset>
  );
}
