import type { ComponentProps, ElementType, MouseEvent, ReactElement, ReactNode } from 'react';
import type { Scale } from '@tiles-kit/components';
import { Checkbox } from '../controls/choices';
import type { ToggleProps } from '../controls/choices';

export interface ListProps extends ComponentProps<'ul'> {
  look?: 'plain' | 'cards' | undefined;
  scale?: Scale | undefined;
  empty?: ReactNode;
}

export function List({ look, scale, empty, ...rest }: ListProps): ReactElement {
  return (
    <>
      <ul role="list" {...rest} data-tk="list" data-look={look} data-scale={scale} />
      {empty != null && <p data-part="empty">{empty}</p>}
    </>
  );
}

const Body = ({ children, note }: { children: ReactNode; note: ReactNode }) => (
  <span data-part="body">
    <span data-part="name">{children}</span>
    {note != null && <span data-part="note">{note}</span>}
  </span>
);

export interface ListRowParts {
  children: ReactNode;
  icon?: ReactNode;
  note?: ReactNode;
  end?: ReactNode;
  current?: boolean | undefined;
}

export type ListRowLinkProps<T extends ElementType = 'a'> = ListRowParts & {
  as?: T | undefined;
  href: string;
  disabled?: undefined;
} & Omit<ComponentProps<T>, keyof ListRowParts | 'as' | 'href' | 'disabled'>;

export type ListRowButtonProps = ListRowParts & {
  as?: undefined;
  href?: undefined;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean | undefined;
} & Omit<ComponentProps<'button'>, keyof ListRowParts | 'onClick' | 'disabled'>;

export type ListRowPlainProps = ListRowParts & {
  as?: undefined;
  href?: undefined;
  onClick?: undefined;
  disabled?: undefined;
} & Omit<ComponentProps<'li'>, keyof ListRowParts | 'onClick'>;

type AnyRow = ListRowParts & {
  as?: ElementType | undefined;
  href?: string | undefined;
  onClick?: unknown;
};

export function ListRow<T extends ElementType = 'a'>(props: ListRowLinkProps<T>): ReactElement;
export function ListRow(props: ListRowButtonProps): ReactElement;
export function ListRow(props: ListRowPlainProps): ReactElement;
export function ListRow({ as: Tag = 'a', icon, note, end, current, children, ...rest }: AnyRow): ReactElement {
  const inside = (
    <>
      {icon}
      <Body note={note}>{children}</Body>
      {end != null && <span data-part="end">{end}</span>}
    </>
  );
  if (rest.href !== undefined)
    return (
      <li>
        <Tag aria-current={current ? 'page' : undefined} {...rest} data-part="row">
          {inside}
        </Tag>
      </li>
    );
  if (rest.onClick)
    return (
      <li>
        <button
          type="button"
          aria-current={current || undefined}
          {...(rest as ComponentProps<'button'>)}
          data-part="row"
        >
          {inside}
        </button>
      </li>
    );
  return (
    <li aria-current={current || undefined} {...(rest as ComponentProps<'li'>)} data-part="row">
      {inside}
    </li>
  );
}

export interface ListTaskProps extends Omit<ToggleProps, 'children'> {
  children: ReactNode;
  indeterminate?: boolean | undefined;
  note?: ReactNode;
  end?: ReactNode;
}

export function ListTask({ note, end, children, ...rest }: ListTaskProps): ReactElement {
  return (
    <li>
      <label data-part="row">
        <Checkbox {...rest} />
        <Body note={note}>{children}</Body>
        {end != null && <span data-part="end">{end}</span>}
      </label>
    </li>
  );
}
