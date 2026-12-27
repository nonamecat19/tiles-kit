import type { ComponentProps, ReactElement, ReactNode } from 'react';
import type { Scale } from '@tiles-kit/components';

export interface SpinnerProps extends Omit<ComponentProps<'span'>, 'children'> {
  label: ReactNode;
  hideLabel?: boolean | undefined;
  scale?: Scale | undefined;
}

export function Spinner({ label, hideLabel, scale, ...rest }: SpinnerProps): ReactElement {
  return (
    <span role="status" {...rest} data-tk="spinner" data-scale={scale}>
      <span data-part={hideLabel ? 'word' : 'label'}>{label}</span>
    </span>
  );
}

export interface SkeletonProps extends Omit<ComponentProps<'span'>, 'children'> {
  shape?: 'line' | 'block' | 'circle' | undefined;
  scale?: Scale | undefined;
}

export function Skeleton({ shape = 'line', scale, ...rest }: SkeletonProps): ReactElement {
  return <span aria-hidden="true" {...rest} data-tk="skeleton" data-shape={shape} data-scale={scale} />;
}

export interface LoadingProps extends ComponentProps<'div'> {
  label: ReactNode;
  lines?: number | undefined;
}

export function Loading({ label, lines = 3, children, ...rest }: LoadingProps): ReactElement {
  return (
    <div role="status" aria-busy="true" {...rest} data-tk="loading">
      <span data-part="word">{label}</span>
      {children ??
        Array.from({ length: lines }, (_, i) => (
          <Skeleton key={i} style={i > 0 && i === lines - 1 ? { width: '60%' } : undefined} />
        ))}
    </div>
  );
}
