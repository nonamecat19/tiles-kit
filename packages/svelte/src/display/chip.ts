import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes, MouseEventHandler } from 'svelte/elements';
import type { Scale, Tone } from '@tiles-kit/components';
import type { Content } from '../binding/content.js';

export interface ChipParts {
  children: Snippet;
  icon?: Content | null | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
}

export type ChipPlainProps = ChipParts & {
  pressed?: undefined;
  onRemove?: undefined;
  removeLabel?: undefined;
  disabled?: undefined;
  onclick?: undefined;
} & Omit<HTMLAttributes<HTMLSpanElement>, keyof ChipParts | 'onclick'>;

export type ChipToggleProps = ChipParts & {
  pressed: boolean;
  onRemove?: undefined;
  removeLabel?: undefined;
} & Omit<HTMLButtonAttributes, keyof ChipParts>;

export type ChipRemoveProps = ChipParts & {
  pressed?: undefined;
  onRemove: MouseEventHandler<HTMLButtonElement>;
  removeLabel: string;
  disabled?: boolean | undefined;
  onclick?: undefined;
} & Omit<HTMLAttributes<HTMLSpanElement>, keyof ChipParts | 'onclick'>;

export type ChipProps = ChipPlainProps | ChipToggleProps | ChipRemoveProps;
