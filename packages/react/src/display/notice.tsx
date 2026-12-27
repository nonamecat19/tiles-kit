import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { KIND_WORDS } from '@tiles-kit/binding';
import type { NotificationKind, Tone } from '@tiles-kit/components';
import type { HeadingLevel } from './header';

export interface NoticeProps extends Omit<ComponentProps<'div'>, 'title'> {
  kind?: NotificationKind | undefined;
  word?: string | undefined;
  title?: ReactNode;
  actions?: ReactNode;
  tone?: Tone | undefined;
}

export function Notice({
  kind = 'info',
  word = KIND_WORDS[kind],
  title,
  actions,
  tone,
  children,
  ...rest
}: NoticeProps): ReactElement {
  const said = <span data-part="word">{`${word}: `}</span>;
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} {...rest} data-tk="notice" data-kind={kind} data-tone={tone}>
      <span data-part="mark" aria-hidden="true" />
      <div data-part="content">
        {title != null && (
          <p data-part="title">
            {said}
            {title}
          </p>
        )}
        {children != null && (
          <div data-part="text">
            {title == null && said}
            {children}
          </div>
        )}
        {actions != null && <div data-part="actions">{actions}</div>}
      </div>
    </div>
  );
}

export interface EmptyProps extends Omit<ComponentProps<'div'>, 'title'> {
  title?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  level?: HeadingLevel | undefined;
}

export function Empty({ title, icon, actions, level, children, ...rest }: EmptyProps): ReactElement {
  const Title = level ? (`h${level}` as const) : 'p';
  return (
    <div {...rest} data-tk="empty">
      {icon}
      {title != null && <Title data-part="title">{title}</Title>}
      {children != null && <div data-part="text">{children}</div>}
      {actions != null && <div data-part="actions">{actions}</div>}
    </div>
  );
}
