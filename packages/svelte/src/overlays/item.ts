import type { Snippet } from 'svelte';
import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { Content } from '../binding/content.js';

export interface MenuItemParts {
  children: Snippet;
  icon?: Content | null | undefined;
  note?: Content | null | undefined;
  end?: Content | null | undefined;
  danger?: boolean | undefined;
  disabled?: boolean | undefined;
}

export type MenuItemProps = MenuItemParts &
  (
    | ({ href?: undefined } & Omit<HTMLButtonAttributes, keyof MenuItemParts | 'role'>)
    | ({ href: string } & Omit<HTMLAnchorAttributes, keyof MenuItemParts | 'role' | 'href'>)
  );

export interface MenuRadioProps extends Omit<HTMLButtonAttributes, keyof MenuItemParts | 'role'>, MenuItemParts {
  checked: boolean;
}

export interface MenuCheckProps extends Omit<HTMLButtonAttributes, keyof MenuItemParts | 'role'>, MenuItemParts {
  checked?: boolean | undefined;
  onCheckedChange?: ((checked: boolean) => void) | undefined;
}

export type AnyItem = MenuItemParts & Record<`aria-${string}`, unknown> & { [key: string]: any };
