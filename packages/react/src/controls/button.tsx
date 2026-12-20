import type { ComponentProps, ElementType, ReactElement } from 'react';
import type { Scale, StatusKind, Tone } from '@tile-kit/components';

export interface ButtonLook {
  look?: 'hot' | 'soft' | 'line' | 'plain' | undefined;
  kind?: StatusKind | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  icon?: boolean | undefined;
  busy?: boolean | undefined;
  pressed?: boolean | undefined;
}

export type ButtonProps<T extends ElementType = 'button'> = ButtonLook & { as?: T | undefined } & Omit<
    ComponentProps<T>,
    keyof ButtonLook | 'as'
  >;

export function Button<T extends ElementType = 'button'>(props: ButtonProps<T>): ReactElement {
  const { as, look, kind, tone, scale, icon, busy, pressed, type, ...rest } = props as ButtonLook & {
    as?: ElementType;
    type?: string;
  };
  const Tag: ElementType = as ?? 'button';
  return (
    <Tag
      aria-busy={busy || undefined}
      aria-pressed={pressed}
      {...rest}
      type={type ?? (Tag === 'button' ? 'button' : undefined)}
      data-tk="button"
      data-look={look}
      data-kind={kind}
      data-tone={kind ? undefined : tone}
      data-scale={scale}
      data-icon={icon ? '' : undefined}
    />
  );
}
