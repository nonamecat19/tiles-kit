import { createContext, use, useLayoutEffect } from 'react';
import type { ComponentProps, MouseEvent, ReactElement } from 'react';
import { tileMarks, tileOptions } from '@tiles-kit/binding';
import type { TileLook, TileRegistry } from '@tiles-kit/binding';

export interface TileProps extends Omit<ComponentProps<'div'>, keyof TileLook>, TileLook {
  onPress?: ((event: MouseEvent<HTMLButtonElement>) => void) | undefined;
}

export const TilesContext = createContext<TileRegistry | null>(null);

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
  const look = { id, size, sizePlain, tone, cut, slot, area, material, label };
  const options = tileOptions(look);
  useLayoutEffect(() => registry?.add(id, options), [registry, id, JSON.stringify(options)]);
  return (
    <div suppressHydrationWarning {...rest} aria-label={onPress ? undefined : name} {...tileMarks(look)}>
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
