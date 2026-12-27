import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { headerScale } from '@tiles-kit/binding';
import type { HeadingLevel } from '@tiles-kit/binding';
import type { Scale } from '@tiles-kit/components';

export type { HeadingLevel };

export interface HeaderProps extends Omit<ComponentProps<'div'>, 'title' | 'children'> {
  title: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  level?: HeadingLevel | undefined;
  scale?: Scale | undefined;
}

export function Header({
  title,
  note,
  actions,
  level = 2,
  scale = headerScale(level),
  ...rest
}: HeaderProps): ReactElement {
  const Title = `h${level}` as const;
  return (
    <div {...rest} data-tk="header" data-scale={scale}>
      <div data-part="text">
        {title != null && <Title data-part="title">{title}</Title>}
        {note != null && <p data-part="note">{note}</p>}
      </div>
      {actions != null && <div data-part="actions">{actions}</div>}
    </div>
  );
}

export type DividerProps =
  | ({ vertical?: boolean | undefined; label?: undefined } & Omit<ComponentProps<'hr'>, 'children'>)
  | ({ vertical?: undefined; label: ReactNode } & Omit<ComponentProps<'div'>, 'children'>);

export function Divider({ vertical, label, ...rest }: DividerProps): ReactElement {
  if (label != null)
    return (
      <div {...(rest as ComponentProps<'div'>)} data-tk="divider">
        <span>{label}</span>
      </div>
    );
  return (
    <hr {...(rest as ComponentProps<'hr'>)} data-tk="divider" aria-orientation={vertical ? 'vertical' : undefined} />
  );
}
