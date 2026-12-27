import type { Snippet } from 'svelte';
import type { HTMLAnchorAttributes, HTMLAttributes, HTMLButtonAttributes, MouseEventHandler } from 'svelte/elements';
import type { HeadingLevel } from '@tiles-kit/binding';
import type { Scale, Tone } from '@tiles-kit/components';
import type { Content } from '../binding/content.js';

export interface CardParts {
  children?: Snippet | undefined;
  title?: Content | null | undefined;
  note?: Content | null | undefined;
  footer?: Content | null | undefined;
  look?: 'line' | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
}

interface Still {
  as?: undefined;
  actions?: undefined;
  level?: undefined;
}

export type CardLinkProps = CardParts &
  Still & {
    href: string;
    current?: boolean | undefined;
    pressed?: undefined;
    disabled?: undefined;
  } & Omit<HTMLAnchorAttributes, keyof CardParts | keyof Still | 'href' | 'current' | 'pressed' | 'disabled'>;

export type CardButtonProps = CardParts &
  Still & {
    href?: undefined;
    current?: undefined;
    onclick: MouseEventHandler<HTMLButtonElement>;
    pressed?: boolean | undefined;
  } & Omit<HTMLButtonAttributes, keyof CardParts | 'onclick'>;

export type CardPlainProps = CardParts & {
  as?: 'div' | 'section' | 'article' | 'li' | undefined;
  href?: undefined;
  onclick?: undefined;
  current?: undefined;
  pressed?: undefined;
  disabled?: undefined;
  actions?: Content | null | undefined;
  level?: HeadingLevel | undefined;
} & Omit<HTMLAttributes<HTMLElement>, keyof CardParts | 'onclick'>;

export type CardProps = CardLinkProps | CardButtonProps | CardPlainProps;
