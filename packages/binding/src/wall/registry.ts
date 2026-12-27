import type { TileOptions } from '@tiles-kit/core';

export interface TileRegistry {
  readonly tiles: Readonly<Record<string, TileOptions>>;
  add(id: string, options: TileOptions): () => void;
  flush(): void;
  clean(): void;
}

export function createTileRegistry(refresh: () => void): TileRegistry {
  const tiles: Record<string, TileOptions> = Object.create(null);
  const claims = new Map<string, TileOptions[]>();
  const seen = new Map<string, TileOptions>();
  const touched = new Set<string>();
  let queued = false;
  const clean = () => {
    for (const id of touched) {
      const now = tiles[id];
      if (now) seen.set(id, now);
      else seen.delete(id);
    }
    touched.clear();
  };
  const flush = () => {
    if ([...touched].some((id) => tiles[id] !== seen.get(id))) refresh();
    clean();
  };
  const settle = (id: string, list: TileOptions[]) => {
    if (list[0]) {
      claims.set(id, list);
      tiles[id] = list[0];
    } else {
      claims.delete(id);
      delete tiles[id];
    }
    touched.add(id);
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      flush();
    });
  };
  return {
    tiles,
    flush,
    clean,
    add(id, options) {
      settle(id, [...(claims.get(id) ?? []), options]);
      return () =>
        settle(
          id,
          (claims.get(id) ?? []).filter((one) => one !== options),
        );
    },
  };
}
