import { createContext, use, useLayoutEffect } from 'react';
import type { ComponentProps, MouseEvent, ReactElement } from 'react';
import type { Tone } from '@tile-kit/components';
import type { Corner, Cuts, Material, Size, TileOptions, TileSize } from '@tile-kit/core';
import type { TileRegistry } from './registry';

export interface TileProps extends Omit<ComponentProps<'div'>, 'id'> {
  id: string;
  size?: TileSize | undefined;
  sizePlain?: TileSize | undefined;
  tone?: Tone | undefined;
  cut?: Cuts | undefined;
  slot?: string | undefined;
  area?: string | undefined;
  material?: Material | undefined;
  label?: string | undefined;
  onPress?: ((event: MouseEvent<HTMLButtonElement>) => void) | undefined;
}

export const TilesContext = createContext<TileRegistry | null>(null);

const CORNERS: readonly Corner[] = ['tl', 'tr', 'br', 'bl'];

function onlyCut(cut: Cuts | undefined): (Size & { corner: Corner }) | undefined {
  const corners = CORNERS.filter((corner) => cut?.[corner]);
  const corner = corners[0];
  return corner && corners.length === 1 ? { corner, ...cut![corner]! } : undefined;
}

export function Tile({
  id,
  size,
  sizePlain,
  tone,
  cut,
  slot,
  area,
  material,
  label,
  onPress,
  'aria-label': name,
  children,
  ...rest
}: TileProps): ReactElement {
  const registry = use(TilesContext);
  const options: TileOptions = { size, sizePlain, cut };
  useLayoutEffect(() => registry?.add(id, options), [registry, id, JSON.stringify(options)]);
  const one = onlyCut(cut);
  return (
    <div
      suppressHydrationWarning
      {...rest}
      aria-label={onPress ? undefined : name}
      data-tile={id}
      data-w={size?.w}
      data-h={size?.h}
      data-cut={one?.corner}
      data-cut-w={one?.w}
      data-cut-h={one?.h}
      data-tone={tone}
      data-slot={slot}
      data-area={area}
      data-mat={material}
      data-label={label}
    >
      {onPress ? (
        <button data-in="" data-bare="" type="button" aria-label={name} onClick={onPress}>
          {children}
        </button>
      ) : (
        <div data-in="">{children}</div>
      )}
    </div>
  );
}
