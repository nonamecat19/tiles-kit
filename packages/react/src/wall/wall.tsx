import { Fragment, useLayoutEffect, useState } from 'react';
import type { ComponentProps, ReactElement, ReactNode, Ref } from 'react';
import { createWallControl, splitWall } from '@tiles-kit/binding';
import type { WallApi, WallSettings, WallState } from '@tiles-kit/binding';
import type { WallOptions } from '@tiles-kit/core';
import { useTurn } from '../binding/control';
import { give, useLatest, useNode } from '../binding/ref';
import { TilesContext } from './tile';

export type { WallApi };

export interface WallBaseProps<Id extends string>
  extends Omit<ComponentProps<'div'>, 'children' | 'onError' | keyof WallOptions>, WallSettings, WallState<Id> {
  api?: Ref<WallApi<Id>> | undefined;
}

export type WallProps<Id extends string = string> = WallBaseProps<Id> &
  ({ order: readonly Id[]; children: (id: Id) => ReactNode } | { order?: undefined; children?: ReactNode });

export function Wall<Id extends string = string>(props: WallProps<Id>): ReactElement {
  const {
    order,
    children,
    editing,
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
  const [settings, attributes] = splitWall(others);
  const [node, attach] = useNode<HTMLDivElement>(ref);
  const [turn, recheck] = useTurn();
  const latest = useLatest({
    settings,
    editing,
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
  const [control] = useState(() => createWallControl(() => latest.current, recheck));

  useLayoutEffect(() => {
    control.mount(node.current!);
    return () => control.destroy();
  }, []);
  useLayoutEffect(() => control.sync(turn));
  useLayoutEffect(() => (outer && control.api ? give(outer, control.api) : undefined), [outer]);

  return (
    <TilesContext value={control.registry}>
      <div {...attributes} data-wall="" ref={attach}>
        {typeof children === 'function'
          ? order?.map((id) => <Fragment key={id}>{(children as (id: string) => ReactNode)(id)}</Fragment>)
          : children}
      </div>
    </TilesContext>
  );
}
