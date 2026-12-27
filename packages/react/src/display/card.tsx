import type { ComponentProps, ElementType, MouseEvent, ReactElement, ReactNode } from 'react';
import type { Scale, Tone } from '@tiles-kit/components';
import { Header } from './header';
import type { HeadingLevel } from './header';

export interface CardParts {
  children?: ReactNode;
  title?: ReactNode;
  note?: ReactNode;
  footer?: ReactNode;
  look?: 'line' | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
}

interface Still {
  actions?: undefined;
  level?: undefined;
}

export type CardLinkProps<T extends ElementType = 'a'> = CardParts &
  Still & {
    as?: T | undefined;
    href: string;
    current?: boolean | undefined;
    pressed?: undefined;
    disabled?: undefined;
  } & Omit<ComponentProps<T>, keyof CardParts | keyof Still | 'as' | 'href' | 'current' | 'pressed' | 'disabled'>;

export type CardButtonProps = CardParts &
  Still & {
    as?: undefined;
    href?: undefined;
    current?: undefined;
    onClick: (event: MouseEvent<HTMLButtonElement>) => void;
    pressed?: boolean | undefined;
  } & Omit<ComponentProps<'button'>, keyof CardParts | 'onClick'>;

export type CardPlainProps = CardParts & {
  as?: 'div' | 'section' | 'article' | 'li' | undefined;
  href?: undefined;
  onClick?: undefined;
  current?: undefined;
  pressed?: undefined;
  disabled?: undefined;
  actions?: ReactNode;
  level?: HeadingLevel | undefined;
} & Omit<ComponentProps<'div'>, keyof CardParts | 'onClick'>;

type AnyCard = CardParts & {
  as?: ElementType | undefined;
  href?: string | undefined;
  onClick?: unknown;
  current?: boolean | undefined;
  pressed?: boolean | undefined;
  actions?: ReactNode;
  level?: HeadingLevel | undefined;
};

export function Card<T extends ElementType = 'a'>(props: CardLinkProps<T>): ReactElement;
export function Card(props: CardButtonProps): ReactElement;
export function Card(props: CardPlainProps): ReactElement;
export function Card({
  as,
  title,
  note,
  footer,
  look,
  tone,
  scale,
  current,
  pressed,
  actions,
  level = 3,
  children,
  ...rest
}: AnyCard): ReactElement {
  const isLink = rest.href !== undefined;
  const isButton = !isLink && rest.onClick !== undefined;
  const isActive = isLink || isButton;
  const Part = isActive ? 'span' : 'div';
  const Tag: ElementType = isButton ? 'button' : (as ?? (isLink ? 'a' : 'div'));
  const hasTitle = title != null || note != null;
  return (
    <Tag
      type={isButton ? 'button' : undefined}
      aria-pressed={isButton ? pressed : undefined}
      aria-current={isLink && current ? 'page' : undefined}
      {...rest}
      data-tk="card"
      data-look={look}
      data-tone={tone}
      data-scale={scale}
    >
      {isActive && hasTitle && (
        <span data-tk="header" data-scale="s">
          <span data-part="text">
            {title != null && <span data-part="title">{title}</span>}
            {note != null && <span data-part="note">{note}</span>}
          </span>
        </span>
      )}
      {!isActive && (hasTitle || actions != null) && (
        <Header title={title} note={note} actions={actions} level={level} scale="s" />
      )}
      {children != null && <Part data-part="body">{children}</Part>}
      {footer != null && <Part data-part="footer">{footer}</Part>}
    </Tag>
  );
}
