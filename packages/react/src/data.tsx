import { useId, useRef, useState } from 'react';
import type { ComponentProps, CSSProperties, ReactNode, Ref } from 'react';
import { bars, progress, tabs } from '@tiles-kit/components';
import type {
  Bars as BarsApi,
  BarsItem,
  BarsOptions,
  Progress as ProgressApi,
  ProgressOptions,
  Tabs as TabsApi,
  TabsChange,
} from '@tiles-kit/components';
import { Checkbox } from './controls';
import type { CheckboxProps } from './controls';
import type { Scale } from './theme';
import { same, useApi, useBrowserEffect, useLatest, useNode } from './use';

export interface TabItem {
  id: string;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean | undefined;
}

export interface TabsProps extends Omit<ComponentProps<'div'>, 'onChange' | 'children'> {
  items: readonly TabItem[];
  label: string;
  selected?: string | undefined;
  defaultSelected?: string | undefined;
  onChange?: ((id: string) => void) | undefined;
  manual?: boolean | undefined;
  vertical?: boolean | undefined;
  look?: 'line' | undefined;
  scale?: Scale | undefined;
}

export function Tabs({
  items,
  label,
  selected,
  defaultSelected,
  onChange,
  manual = false,
  vertical,
  look,
  scale,
  ref,
  ...rest
}: TabsProps) {
  const uid = useId();
  const [node, attach] = useNode<HTMLDivElement>(ref);
  const api = useRef<TabsApi | null>(null);
  const [first] = useState(() => selected ?? defaultSelected ?? items.find((item) => !item.disabled)?.id ?? '');
  const last = useRef(first);
  const latest = useLatest({ selected, onChange });
  const panel = (id: string) => `${uid}-${id}`;
  const shape = JSON.stringify(items.map(({ id, disabled = false }) => [id, disabled]));

  useBrowserEffect(() => {
    const el = node.current!;
    if (!items.length) return;
    const created = tabs(el, { manual });
    const wanted = latest.current.selected ?? last.current;
    if (items.some((item) => item.id === wanted)) created.select(panel(wanted));
    last.current = created.selected.slice(uid.length + 1);
    api.current = created;
    const change = (event: Event) => {
      if (event.target !== el) return;
      const id = (event as CustomEvent<TabsChange>).detail.id.slice(uid.length + 1);
      if (latest.current.selected !== undefined) event.preventDefault();
      else last.current = id;
      latest.current.onChange?.(id);
    };
    el.addEventListener('tk-change', change);
    return () => {
      el.removeEventListener('tk-change', change);
      created.destroy();
      api.current = null;
    };
  }, [shape, manual, vertical]);

  useBrowserEffect(() => {
    if (selected === undefined || !items.some((item) => item.id === selected)) return;
    last.current = selected;
    api.current?.select(panel(selected));
  }, [selected]);

  return (
    <div
      {...rest}
      data-tk="tabs"
      data-look={look}
      data-scale={scale}
      data-vertical={vertical ? '' : undefined}
      ref={attach}
    >
      <div data-part="list" aria-label={label}>
        {items.map((item) => (
          <button key={item.id} type="button" data-part="tab" aria-controls={panel(item.id)} disabled={item.disabled}>
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item) => (
        <div key={item.id} data-part="panel" id={panel(item.id)} hidden={item.id !== first}>
          {item.content}
        </div>
      ))}
    </div>
  );
}

interface Measured {
  value: number | null;
  max?: number | undefined;
  format?: ProgressOptions['format'] | undefined;
  locale?: string | undefined;
  waiting?: string | undefined;
  scale?: Scale | undefined;
}

const useProgress = <T extends HTMLElement>(
  ref: Ref<T> | undefined,
  { value, max = 100, format, locale, waiting }: Measured,
) => {
  const [node, attach] = useNode<T>(ref);
  const api = useRef<ProgressApi | null>(null);
  const latest = useLatest(format);
  const kind = typeof format === 'function' ? 'function' : JSON.stringify(format);

  useBrowserEffect(() => {
    const now = latest.current;
    const words =
      typeof now === 'function' ? (at: number, top: number) => (latest.current as typeof now)(at, top) : now;
    const created = progress(node.current!, {
      ...(words === undefined ? {} : { format: words }),
      ...(locale === undefined ? {} : { locale }),
      ...(waiting === undefined ? {} : { waiting }),
    });
    api.current = created;
    return () => {
      created.destroy();
      api.current = null;
    };
  }, [kind, locale, waiting]);
  useBrowserEffect(() => api.current?.set(value, max));
  return attach;
};

export interface ProgressProps extends Omit<ComponentProps<'progress'>, 'value' | 'max' | 'children'>, Measured {
  label: ReactNode;
}

export function Progress({ value, max = 100, label, format, locale, waiting, scale, id, ref, ...rest }: ProgressProps) {
  const own = useId();
  const attach = useProgress(ref, { value, max, format, locale, waiting });
  return (
    <div data-tk="measure">
      <label htmlFor={id ?? own}>{label}</label>
      <span data-part="value" />
      <progress
        {...rest}
        id={id ?? own}
        data-tk="progress"
        data-scale={scale}
        max={max}
        value={value ?? undefined}
        ref={attach}
      />
    </div>
  );
}

export interface RingProps extends Omit<ComponentProps<'div'>, 'children'>, Measured {
  label: string;
}

export function Ring({ value, max = 100, label, format, locale, waiting, scale, style, ref, ...rest }: RingProps) {
  const attach = useProgress(ref, { value, max, format, locale, waiting });
  return (
    <div
      {...rest}
      data-tk="ring"
      data-scale={scale}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value ?? undefined}
      style={
        value === null ? style : ({ '--tk-progress': Math.min(1, Math.max(0, value / max)), ...style } as CSSProperties)
      }
      ref={attach}
    >
      <span data-part="value" />
    </div>
  );
}

export interface ListProps extends ComponentProps<'ul'> {
  look?: 'plain' | 'cards' | undefined;
  scale?: Scale | undefined;
  empty?: ReactNode;
}

export const List = ({ look, scale, empty, ...rest }: ListProps) => (
  <>
    <ul role="list" {...rest} data-tk="list" data-look={look} data-scale={scale} />
    {empty != null && <p data-part="empty">{empty}</p>}
  </>
);

interface RowParts {
  icon?: ReactNode;
  note?: ReactNode;
  end?: ReactNode;
}

const Body = ({ children, note }: { children: ReactNode; note: ReactNode }) => (
  <span data-part="body">
    <span data-part="name">{children}</span>
    {note != null && <span data-part="note">{note}</span>}
  </span>
);

export interface ListRowProps extends RowParts {
  children: ReactNode;
  href?: string | undefined;
  onClick?: ((event: React.MouseEvent<HTMLElement>) => void) | undefined;
  current?: boolean | undefined;
  disabled?: boolean | undefined;
}

export function ListRow({ icon, note, end, href, onClick, current, disabled, children }: ListRowProps) {
  const inside = (
    <>
      {icon}
      <Body note={note}>{children}</Body>
      {end != null && <span data-part="end">{end}</span>}
    </>
  );
  if (href !== undefined)
    return (
      <li>
        <a data-part="row" href={href} onClick={onClick} aria-current={current ? 'page' : undefined}>
          {inside}
        </a>
      </li>
    );
  if (onClick)
    return (
      <li>
        <button type="button" data-part="row" onClick={onClick} disabled={disabled} aria-current={current || undefined}>
          {inside}
        </button>
      </li>
    );
  return (
    <li data-part="row" aria-current={current || undefined}>
      {inside}
    </li>
  );
}

export interface ListTaskProps extends Omit<CheckboxProps, 'hint'>, Omit<RowParts, 'icon'> {
  children: ReactNode;
}

export const ListTask = ({ note, end, children, ...rest }: ListTaskProps) => (
  <li>
    <label data-part="row">
      <Checkbox {...rest} />
      <Body note={note}>{children}</Body>
      {end != null && <span data-part="end">{end}</span>}
    </label>
  </li>
);

export interface BarsProps
  extends Omit<ComponentProps<'figure'>, 'onSelect' | 'children'>, Omit<BarsOptions, 'data' | 'label' | 'onSelect'> {
  data: readonly BarsItem[];
  label: ReactNode;
  scale?: Scale | undefined;
  onSelect?: ((item: BarsItem, index: number) => void) | undefined;
  api?: Ref<BarsApi> | undefined;
}

export function Bars({
  data,
  label,
  look,
  format,
  short,
  labels,
  min,
  max,
  highlight,
  grid,
  mark,
  empty,
  locale,
  onSelect,
  scale,
  api: outer,
  ref,
  ...rest
}: BarsProps) {
  const [node, attach] = useNode<HTMLElement>(ref);
  const api = useRef<BarsApi | null>(null);
  const latest = useLatest(onSelect);
  const selectable = onSelect !== undefined;
  const picked = Object.fromEntries(
    Object.entries({ data, look, format, short, labels, min, max, highlight, grid, mark, empty, locale }).filter(
      ([, value]) => value !== undefined,
    ),
  ) as BarsOptions;
  const given = useRef(picked);
  const top = Math.max(1e-9, max ?? 0, ...data.map((item) => item.value ?? 0));

  useBrowserEffect(() => {
    const created = bars(node.current!, {
      ...given.current,
      ...(selectable ? { onSelect: (item, index) => latest.current?.(item, index) } : {}),
    });
    api.current = created;
    return () => {
      created.destroy();
      api.current = null;
    };
  }, [selectable]);

  useBrowserEffect(() => {
    if (same(given.current, picked)) return;
    const dropped = Object.fromEntries(Object.keys(given.current).map((key) => [key, undefined]));
    given.current = picked;
    api.current?.update({ ...dropped, ...picked });
  });

  useApi(outer, () => api.current, [selectable]);

  return (
    <figure {...rest} data-tk="bars" data-look={look === 'rows' ? 'rows' : undefined} data-scale={scale} ref={attach}>
      <figcaption>{label}</figcaption>
      <ul role="list" data-part="plot" style={{ '--tk-n': data.length } as CSSProperties}>
        {data.map((item, i) => (
          <li key={i} data-part="bar" style={{ '--tk-to': Math.max(0, item.value ?? 0) / top } as CSSProperties}>
            <span data-part="label">{item.label}</span> <span data-part="value">{item.value}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
