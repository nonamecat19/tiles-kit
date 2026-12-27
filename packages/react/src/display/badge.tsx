import type { ComponentProps, ReactElement } from 'react';
import type { NotificationKind, Scale, Tone } from '@tiles-kit/components';

export interface BadgeProps extends ComponentProps<'span'> {
  kind?: NotificationKind | undefined;
  dot?: boolean | undefined;
  look?: 'hot' | 'soft' | 'line' | 'plain' | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
}

export function Badge({
  kind,
  dot = kind !== undefined,
  look,
  tone,
  scale,
  children,
  ...rest
}: BadgeProps): ReactElement {
  return (
    <span
      {...rest}
      data-tk="badge"
      data-kind={kind}
      data-look={look}
      data-tone={kind && kind !== 'info' ? undefined : tone}
      data-scale={scale}
    >
      {dot && <span data-part="mark" aria-hidden="true" />}
      {children}
    </span>
  );
}

export interface DotProps extends Omit<ComponentProps<'span'>, 'children'> {
  label: string;
  kind?: NotificationKind | undefined;
  scale?: Scale | undefined;
}

export function Dot({ label, kind, scale, ...rest }: DotProps): ReactElement {
  return <span role="img" aria-label={label} {...rest} data-tk="dot" data-kind={kind} data-scale={scale} />;
}

export type KbdProps = ComponentProps<'kbd'>;

export function Kbd(props: KbdProps): ReactElement {
  return <kbd {...props} data-tk="kbd" />;
}
