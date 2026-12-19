import { Fragment, useLayoutEffect, useReducer, useRef, useState } from 'react';
import type { ComponentProps, ReactElement, ReactNode, Ref } from 'react';
import { WALL_OPTIONS, wall } from '@tile-kit/core';
import type { Saved, SavedInput, Sizes, Wall as WallHandle, WallError, WallInfo, WallOptions } from '@tile-kit/core';
import { createModel, load } from '@tile-kit/core/engine';
import { give, useLatest, useNode } from '../binding/ref';
import { forward, outline, same } from '../binding/same';
import { createTileRegistry } from './registry';
import { TilesContext } from './tile';

type Options = Omit<WallOptions, 'tiles'>;

export interface WallApi<Id extends string = string> {
  readonly element: HTMLElement;
  readonly opened: Id | null;
  open(id: Id | null): void;
  save(): Saved<Id>;
  load(saved: SavedInput<Id> | null | undefined): void;
  info(): WallInfo<Id> | null;
  settled(): Promise<void>;
  refresh(): void;
}

export interface WallBaseProps<Id extends string>
  extends Omit<ComponentProps<'div'>, 'children' | 'onError' | keyof WallOptions>, Options {
  editing?: boolean | undefined;
  opened?: Id | null | undefined;
  onOpenedChange?: ((id: Id | null) => void) | undefined;
  onOrderChange?: ((order: Id[]) => void) | undefined;
  sizes?: Sizes | undefined;
  onSizesChange?: ((sizes: Sizes) => void) | undefined;
  onLayout?: ((info: WallInfo<Id>) => void) | undefined;
  onRest?: (() => void) | undefined;
  onError?: ((error: WallError) => void) | undefined;
  api?: Ref<WallApi<Id>> | undefined;
}

export type WallProps<Id extends string = string> = WallBaseProps<Id> &
  ({ order: readonly Id[]; children: (id: Id) => ReactNode } | { order?: undefined; children?: ReactNode });

const NAMES = WALL_OPTIONS.filter((name) => name !== 'tiles') as readonly (keyof Options)[];
const always = () => true;

function split(props: object): [options: Options, attributes: ComponentProps<'div'>] {
  const attributes: Record<string, unknown> = { ...props };
  const options = Object.fromEntries(NAMES.map((name) => [name, attributes[name]]));
  for (const name of NAMES) delete attributes[name];
  return [options, attributes];
}

const summary = (options: Options) => ({ ...options, labels: options.labels && outline(options.labels, always) });
const readable = (sizes: Sizes) => load(createModel(), { sizes }).sizes;

function agree(a: readonly string[], b: readonly string[]): boolean {
  const known = a.filter((id) => b.includes(id));
  return b.filter((id) => a.includes(id)).every((id, i) => id === known[i]);
}

const control = (stage: WallHandle, loaded: () => void): WallApi => ({
  element: stage.element,
  get opened() {
    return stage.opened;
  },
  open(id) {
    stage.open(id);
  },
  save: () => stage.save(),
  load(saved) {
    stage.load(saved);
    loaded();
  },
  info: () => stage.info(),
  settled: () => stage.settled(),
  refresh() {
    stage.refresh();
  },
});

export function Wall<Id extends string = string>(props: WallProps<Id>): ReactElement {
  const {
    order,
    children,
    editing = false,
    opened,
    onOpenedChange,
    onOrderChange,
    sizes,
    onSizesChange,
    onLayout,
    onRest,
    onError,
    api: outer,
    ref,
    ...others
  } = props as unknown as WallBaseProps<string> & { order?: readonly string[]; children?: ReactNode };
  const [options, attributes] = split(others);
  const [node, attach] = useNode<HTMLDivElement>(ref);
  const stage = useRef<WallHandle | null>(null);
  const given = useRef<object>({});
  const matched = useRef<{ editing: boolean; state: string }>({ editing: false, state: '' });
  const seenSizes = useRef<Sizes>({});
  const isMatching = useRef(false);
  const isAwaited = useRef(false);
  const [registry] = useState(() => createTileRegistry(() => void stage.current?.refresh()));
  const [turn, recheck] = useReducer((n: number) => n + 1, 0);
  const latest = useLatest({
    options,
    order,
    opened,
    sizes,
    onOpenedChange,
    onOrderChange,
    onSizesChange,
    onLayout,
    onRest,
    onError,
  });

  const wanted = (): Options => ({
    ...options,
    labels: options.labels && forward(options.labels, always, () => latest.current.options.labels),
  });

  useLayoutEffect(() => {
    const el = node.current!;
    const off = new AbortController();
    const listen = <K extends keyof HTMLElementEventMap>(name: K, run: (event: HTMLElementEventMap[K]) => void) =>
      el.addEventListener(name, (event) => event.target === el && run(event), { signal: off.signal });

    listen('tk-layout', ({ detail }) => {
      registry.clean();
      latest.current.onLayout?.(detail);
      if (isAwaited.current && detail.order.includes(latest.current.opened!)) recheck();
    });
    listen('tk-rest', () => latest.current.onRest?.());
    listen('tk-error', (event) => {
      if (!latest.current.onError) return;
      event.preventDefault();
      latest.current.onError(event.detail.error);
    });
    listen('tk-open', ({ detail }) => {
      if (detail.id === latest.current.opened) return;
      latest.current.onOpenedChange?.(detail.id);
      if (latest.current.opened !== undefined) recheck();
    });
    listen('tk-order', (event) => {
      const isControlled = latest.current.order !== undefined;
      if (isControlled) event.preventDefault();
      if (isControlled && isMatching.current) return;
      latest.current.onOrderChange?.(event.detail.order);
      if (isControlled) recheck();
    });
    listen('tk-save', ({ detail }) => {
      if (same(seenSizes.current, detail.sizes)) return;
      seenSizes.current = detail.sizes;
      latest.current.onSizesChange?.(detail.sizes);
      if (latest.current.sizes) recheck();
    });

    given.current = summary(options);
    matched.current = { editing: false, state: '' };
    const created = wall(el, { ...wanted(), tiles: registry.tiles });
    stage.current = created;
    seenSizes.current = {};
    return () => {
      off.abort();
      created.destroy();
      stage.current = null;
    };
  }, []);

  const match = (now: WallHandle, wasOpened: string | null) => {
    isAwaited.current = false;
    if (!order && !sizes && opened === undefined) return;
    const saved = now.save();
    isAwaited.current = typeof opened === 'string' && !saved.order.includes(opened);
    const held = sizes && readable(sizes);
    if (held) seenSizes.current = held;
    if ((order && !agree(saved.order, order)) || (held && !same(saved.sizes, held))) {
      isMatching.current = true;
      now.load({ order: order ?? saved.order, sizes: held ?? saved.sizes });
      isMatching.current = false;
    }
    const hasLeft = wasOpened === opened && now.opened !== opened;
    if (opened !== undefined && !isAwaited.current && !hasLeft && now.opened !== opened) now.open(opened);
  };

  useLayoutEffect(() => {
    const now = stage.current;
    if (!now) return;
    const wasOpened = now.opened;
    now.batch(() => {
      const next = summary(options);
      if (!same(given.current, next)) {
        given.current = next;
        now.set(wanted());
      }
      const last = matched.current;
      const state = JSON.stringify({ order, sizes, opened, turn });
      matched.current = { editing, state };
      if (last.editing !== editing) now.edit(editing);
      if (last.state !== state || isAwaited.current) match(now, wasOpened);
      registry.flush();
    });
  });

  useLayoutEffect(() => {
    const now = stage.current;
    if (!now || !outer) return;
    const api = control(now, () => {
      const loaded = now.save().sizes;
      const isKnown = same(seenSizes.current, loaded);
      seenSizes.current = loaded;
      if (isKnown || !latest.current.sizes) return;
      latest.current.onSizesChange?.(loaded);
      recheck();
    });
    return give(outer as Ref<WallApi>, api);
  }, [outer]);

  return (
    <TilesContext value={registry}>
      <div {...attributes} data-wall="" ref={attach}>
        {typeof children === 'function'
          ? order?.map((id) => <Fragment key={id}>{(children as (id: string) => ReactNode)(id)}</Fragment>)
          : children}
      </div>
    </TilesContext>
  );
}
