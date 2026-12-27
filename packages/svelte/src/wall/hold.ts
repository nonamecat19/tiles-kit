import { getContext, setContext } from 'svelte';
import type { TileRegistry } from '@tiles-kit/binding';

export interface Hold {
  add(tile: HTMLElement): () => void;
  mend(el: HTMLElement): void;
  watch(el: HTMLElement): () => void;
}

export function createHold(): Hold {
  const tiles = new Set<HTMLElement>();
  const mend = (el: HTMLElement) => {
    for (const tile of tiles) if (!tile.parentNode) el.append(tile);
  };
  return {
    mend,
    add(tile) {
      if (tile.parentElement?.hasAttribute('data-wall')) tiles.add(tile);
      return () => tiles.delete(tile);
    },
    watch(el) {
      const watcher = new MutationObserver(() => mend(el));
      watcher.observe(el, { childList: true });
      return () => watcher.disconnect();
    },
  };
}

export interface WallContext {
  readonly registry: TileRegistry;
  readonly hold: Hold;
}

const KEY = Symbol('tiles-kit wall');
export const giveWall = (wall: WallContext): WallContext => setContext(KEY, wall);
export const findWall = (): WallContext | undefined => getContext(KEY);
