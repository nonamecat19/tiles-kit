import type { Snippet } from 'svelte';
import type { HTMLInputAttributes } from 'svelte/elements';
import type { Scale } from '@tiles-kit/components';
import type { Content } from '../binding/content.js';

export interface ToggleProps extends Omit<
  HTMLInputAttributes,
  'type' | 'children' | 'indeterminate' | 'bind:indeterminate'
> {
  scale?: Scale | undefined;
}
export type ToggleText =
  { children: Snippet; hint?: Content | null | undefined } | { children?: undefined; hint?: undefined };
export type RadioProps = ToggleProps & ToggleText;
export type SwitchProps = ToggleProps & ToggleText;
export type CheckboxProps = ToggleProps & ToggleText & { indeterminate?: boolean | undefined };
