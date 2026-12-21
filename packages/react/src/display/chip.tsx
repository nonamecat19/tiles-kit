import type { ComponentProps, MouseEvent, ReactElement, ReactNode } from 'react';
import type { Scale, Tone } from '@tile-kit/components';

export interface ChipParts {
  children: ReactNode;
  icon?: ReactNode;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
}

export type ChipPlainProps = ChipParts & {
  pressed?: undefined;
  onRemove?: undefined;
  removeLabel?: undefined;
  disabled?: undefined;
  onClick?: undefined;
} & Omit<ComponentProps<'span'>, keyof ChipParts | 'onClick'>;

export type ChipToggleProps = ChipParts & {
  pressed: boolean;
  onRemove?: undefined;
  removeLabel?: undefined;
} & Omit<ComponentProps<'button'>, keyof ChipParts>;

export type ChipRemoveProps = ChipParts & {
  pressed?: undefined;
  onRemove: (event: MouseEvent<HTMLButtonElement>) => void;
  removeLabel: string;
  disabled?: boolean | undefined;
  onClick?: undefined;
} & Omit<ComponentProps<'span'>, keyof ChipParts | 'onClick'>;

type AnyChip = ChipParts & {
  pressed?: boolean | undefined;
  onRemove?: ((event: MouseEvent<HTMLButtonElement>) => void) | undefined;
  removeLabel?: string | undefined;
  disabled?: boolean | undefined;
};

export function Chip(props: ChipToggleProps): ReactElement;
export function Chip(props: ChipRemoveProps): ReactElement;
export function Chip(props: ChipPlainProps): ReactElement;
export function Chip({
  icon,
  tone,
  scale,
  pressed,
  onRemove,
  removeLabel,
  disabled,
  children,
  ...rest
}: AnyChip): ReactElement {
  const look = { 'data-tk': 'chip', 'data-tone': tone, 'data-scale': scale };
  const inside = (
    <>
      {icon}
      <span data-part="label">{children}</span>
    </>
  );
  if (pressed !== undefined)
    return (
      <button type="button" {...rest} disabled={disabled} aria-pressed={pressed} {...look}>
        {inside}
      </button>
    );
  return (
    <span {...rest} {...look}>
      {inside}
      {onRemove && (
        <button type="button" data-part="remove" aria-label={removeLabel} disabled={disabled} onClick={onRemove}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 7l10 10M17 7 7 17" />
          </svg>
        </button>
      )}
    </span>
  );
}
