import { WALL_OPTIONS } from '@tiles-kit/core';
import type { WallOptions } from '@tiles-kit/core';

export type WallSettings = Omit<WallOptions, 'tiles'>;

export const WALL_SETTINGS = WALL_OPTIONS.filter((name) => name !== 'tiles') as readonly (keyof WallSettings)[];

export function splitWall<T extends object>(props: T): [settings: WallSettings, rest: Omit<T, keyof WallSettings>] {
  const rest = { ...props } as Record<string, unknown>;
  const settings = Object.fromEntries(WALL_SETTINGS.map((name) => [name, rest[name]]));
  for (const name of WALL_SETTINGS) delete rest[name];
  return [settings, rest as Omit<T, keyof WallSettings>];
}
