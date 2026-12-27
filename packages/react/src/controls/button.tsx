import type { ComponentProps, ElementType, ReactElement } from 'react';
import { buttonMarks } from '@tiles-kit/binding';
import type { ButtonLook } from '@tiles-kit/binding';

export type { ButtonLook };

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
      {...buttonMarks({ look, kind, tone, scale, icon })}
    />
  );
}
