import type { Snippet } from 'svelte';
import type { HTMLAnchorAttributes, HTMLButtonAttributes, HTMLLiAttributes, MouseEventHandler } from 'svelte/elements';
import type { Content } from '../binding/content.js';
import type { ToggleProps } from '../controls/toggle.js';

export interface ListRowParts {
  children: Snippet;
  icon?: Content | null | undefined;
  note?: Content | null | undefined;
  end?: Content | null | undefined;
  current?: boolean | undefined;
}

export type ListRowLinkProps = ListRowParts & { href: string; disabled?: undefined } & Omit<
    HTMLAnchorAttributes,
    keyof ListRowParts | 'href' | 'disabled'
  >;

export type ListRowButtonProps = ListRowParts & {
  href?: undefined;
  onclick: MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean | undefined;
} & Omit<HTMLButtonAttributes, keyof ListRowParts | 'onclick' | 'disabled'>;

export type ListRowPlainProps = ListRowParts & {
  href?: undefined;
  onclick?: undefined;
  disabled?: undefined;
} & Omit<HTMLLiAttributes, keyof ListRowParts | 'onclick'>;

export type ListRowProps = ListRowLinkProps | ListRowButtonProps | ListRowPlainProps;

export interface ListTaskProps extends ToggleProps {
  children: Snippet;
  indeterminate?: boolean | undefined;
  note?: Content | null | undefined;
  end?: Content | null | undefined;
}
