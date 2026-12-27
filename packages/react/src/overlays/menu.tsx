import { useId } from 'react';
import type { ComponentProps, ElementType, MouseEvent, ReactElement, ReactNode } from 'react';
import { menu } from '@tiles-kit/components';
import type { MenuOptions, Scale } from '@tiles-kit/components';
import { useFloat } from './float';
import type { FloatApi, FloatProps } from './float';

export type MenuApi = FloatApi;

export interface MenuProps extends FloatProps {
  scale?: Scale | undefined;
}

const OPTIONS: MenuOptions = { check: false };
const create = (el: HTMLElement, options: MenuOptions) => menu(el, options);

export function Menu({ scale, children, ...props }: MenuProps): ReactElement {
  const [id, attach, trigger] = useFloat(create, OPTIONS, props);
  const { trigger: _, open, onOpenChange, side, align, tone = 'c', api, ref, ...rest } = props;
  return (
    <>
      {trigger}
      <div
        {...rest}
        id={id}
        role="menu"
        popover="auto"
        data-tk="menu"
        data-side={side}
        data-align={align}
        data-tone={tone}
        data-scale={scale}
        ref={attach}
      >
        <div data-part="panel">{children}</div>
      </div>
    </>
  );
}

export interface MenuItemParts {
  children: ReactNode;
  icon?: ReactNode;
  note?: ReactNode;
  end?: ReactNode;
  danger?: boolean | undefined;
  disabled?: boolean | undefined;
}

export type MenuItemProps<T extends ElementType = 'button'> = MenuItemParts & { as?: T | undefined } & Omit<
    ComponentProps<T>,
    keyof MenuItemParts | 'as' | 'role'
  >;

type AnyItem = MenuItemParts & { as?: ElementType | undefined; type?: string | undefined };

function Item({ as, type, icon, note, end, danger, disabled, children, ...rest }: AnyItem): ReactElement {
  const Tag: ElementType = as ?? 'button';
  return (
    <Tag
      role="menuitem"
      tabIndex={-1}
      aria-disabled={disabled || undefined}
      {...rest}
      type={type ?? (Tag === 'button' ? 'button' : undefined)}
      data-part="item"
      data-danger={danger ? '' : undefined}
    >
      {icon}
      <span data-part="body">
        {children}
        {note != null && <span data-part="note">{note}</span>}
      </span>
      {end != null && <span data-part="end">{end}</span>}
    </Tag>
  );
}

export function MenuItem<T extends ElementType = 'button'>(props: MenuItemProps<T>): ReactElement {
  return <Item {...(props as AnyItem)} />;
}

export interface MenuCheckProps extends Omit<ComponentProps<'button'>, keyof MenuItemParts | 'role'>, MenuItemParts {
  checked: boolean;
  onCheckedChange?: ((checked: boolean) => void) | undefined;
}

export function MenuCheck({ checked, onCheckedChange, onClick, ...rest }: MenuCheckProps): ReactElement {
  const click = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (!event.defaultPrevented) onCheckedChange?.(!checked);
  };
  const state = { role: 'menuitemcheckbox', 'aria-checked': checked, onClick: click };
  return <Item {...rest} {...state} />;
}

export interface MenuRadioProps extends Omit<ComponentProps<'button'>, keyof MenuItemParts | 'role'>, MenuItemParts {
  checked: boolean;
}

export function MenuRadio({ checked, ...rest }: MenuRadioProps): ReactElement {
  const state = { role: 'menuitemradio', 'aria-checked': checked };
  return <Item {...rest} {...state} />;
}

export interface MenuGroupProps extends ComponentProps<'div'> {
  label: ReactNode;
}

export function MenuGroup({ label, children, ...rest }: MenuGroupProps): ReactElement {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} {...rest}>
      <span data-part="label" id={id}>
        {label}
      </span>
      {children}
    </div>
  );
}
