import { useRef } from 'react';
import type { ComponentProps, Ref } from 'react';
import { wall } from '@tiles-kit/core';
import type { Wall as WallApi, WallInfo, WallOptions } from '@tiles-kit/core';
import type { Tone } from './theme';
import { same, useApi, useBrowserEffect, useLatest, useNode } from './use';

export interface WallProps extends ComponentProps<'div'> {
  options?: WallOptions | undefined;
  editing?: boolean | undefined;
  opened?: string | null | undefined;
  onOrder?: ((order: string[]) => void) | undefined;
  onOpened?: ((id: string | null) => void) | undefined;
  onLayout?: ((info: WallInfo) => void) | undefined;
  api?: Ref<WallApi> | undefined;
}

export function Wall({
  options,
  editing = false,
  opened,
  onOrder,
  onOpened,
  onLayout,
  api: outer,
  ref,
  ...rest
}: WallProps) {
  const [node, attach] = useNode<HTMLDivElement>(ref);
  const api = useRef<WallApi | null>(null);
  const given = useRef<WallOptions>(options ?? {});
  const seen = useRef<string | null>(null);
  const latest = useLatest({ onOrder, onOpened, onLayout });

  useBrowserEffect(() => {
    const el = node.current!;
    const off = new AbortController();
    el.addEventListener(
      'tk-order',
      (event) => {
        if (event.target !== el || !latest.current.onOrder) return;
        event.preventDefault();
        latest.current.onOrder((event as CustomEvent<{ order: string[] }>).detail.order);
      },
      { signal: off.signal },
    );
    el.addEventListener(
      'tk-layout',
      (event) => {
        if (event.target !== el) return;
        const now = api.current?.focused ?? null;
        if (now !== seen.current) {
          seen.current = now;
          latest.current.onOpened?.(now);
        }
        latest.current.onLayout?.((event as CustomEvent<WallInfo>).detail);
      },
      { signal: off.signal },
    );
    const created = wall(el, given.current);
    api.current = created;
    return () => {
      off.abort();
      created.destroy();
      api.current = null;
      seen.current = null;
    };
  }, []);

  useBrowserEffect(() => {
    if (same(given.current, options ?? {})) return;
    const dropped = Object.fromEntries(Object.keys(given.current).map((key) => [key, undefined]));
    given.current = options ?? {};
    api.current?.set({ ...dropped, ...options });
  });

  useBrowserEffect(() => {
    api.current?.edit(editing);
  }, [editing]);

  useBrowserEffect(() => {
    if (opened === undefined || !api.current || api.current.focused === opened) return;
    seen.current = opened;
    api.current.focus(opened);
  }, [opened]);

  useApi(outer, () => api.current, []);

  return <div {...rest} data-wall="" ref={attach} />;
}

export interface TileProps extends Omit<ComponentProps<'div'>, 'id'> {
  id: string;
  size?: string | undefined;
  sizePlain?: string | undefined;
  tone?: Tone | undefined;
  cut?: string | undefined;
  slot?: string | undefined;
  area?: string | undefined;
  material?: string | undefined;
  label?: string | undefined;
}

export const Tile = ({ id, size, sizePlain, tone, cut, slot, area, material, label, children, ...rest }: TileProps) => (
  <div
    {...rest}
    data-tile={id}
    data-size={size}
    data-size-plain={sizePlain}
    data-tone={tone}
    data-cut={cut}
    data-slot={slot}
    data-area={area}
    data-mat={material}
    data-label={label}
  >
    <div data-in="">{children}</div>
  </div>
);
