import { useId } from 'react';
import type { ComponentProps, CSSProperties, ReactElement, ReactNode, Ref } from 'react';
import { progress, progressView } from '@tile-kit/components';
import type { ProgressOptions, Scale, StatusKind } from '@tile-kit/components';
import { useWidget } from '../binding/widget';

function useProgress<T extends HTMLElement>(ref: Ref<T> | undefined, options: ProgressOptions) {
  const [attach] = useWidget((el: T, given: ProgressOptions) => progress(el, given), options, { ref });
  const isCertain = options.locale !== undefined || typeof options.format === 'function';
  const { value, max, share, text } = progressView(options);
  return { attach, value: value ?? undefined, max, share, text: isCertain ? text : undefined };
}

export interface ProgressProps
  extends Omit<ComponentProps<'progress'>, 'value' | 'max' | 'children'>, Omit<ProgressOptions, 'value'> {
  value: number | null;
  label: ReactNode;
  kind?: StatusKind | undefined;
  scale?: Scale | undefined;
}

export function Progress({
  value,
  max,
  label,
  format,
  locale,
  waiting,
  kind,
  scale,
  id,
  ref,
  ...rest
}: ProgressProps): ReactElement {
  const own = useId();
  const view = useProgress(ref, { value, max, format, locale, waiting });
  return (
    <div data-tk="measure">
      <label htmlFor={id ?? own}>{label}</label>
      <span data-part="value">{view.text}</span>
      <progress
        {...rest}
        id={id ?? own}
        data-tk="progress"
        data-kind={kind}
        data-scale={scale}
        max={view.max}
        value={view.value}
        ref={view.attach}
      />
    </div>
  );
}

export interface RingProps extends Omit<ComponentProps<'div'>, 'children'>, Omit<ProgressOptions, 'value'> {
  value: number | null;
  label: string;
  kind?: StatusKind | undefined;
  scale?: Scale | undefined;
}

export function Ring({
  value,
  max,
  label,
  format,
  locale,
  waiting,
  kind,
  scale,
  style,
  ref,
  ...rest
}: RingProps): ReactElement {
  const view = useProgress(ref, { value, max, format, locale, waiting });
  return (
    <div
      {...rest}
      data-tk="ring"
      data-kind={kind}
      data-scale={scale}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={view.max}
      aria-valuenow={view.value}
      style={view.share === null ? style : ({ '--tk-progress': view.share, ...style } as CSSProperties)}
      ref={view.attach}
    >
      <span data-part="value">{view.text}</span>
    </div>
  );
}
