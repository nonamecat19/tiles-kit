import { syncOrder } from '../engine/model';
import type { Model } from '../engine/model';

export interface Roster {
  readonly tiles: ReadonlyMap<string, HTMLElement>;
  readonly order: readonly string[];
  readonly firstOrder: readonly string[];
  ids(): string[];
  owner(target: EventTarget | null): HTMLElement | null;
  collect(): void;
  reorder(order: readonly string[]): void;
  wanted(model: Model): string[] | null;
}

export interface RosterEvents {
  added(tile: HTMLElement, position: number): void;
  removed(id: string, tile: HTMLElement): void;
  repeated(id: string): void;
}

export function createRoster(el: HTMLElement, events: RosterEvents): Roster {
  let tiles = new Map<string, HTMLElement>();
  let order: string[] = [];
  const firstOrder: string[] = [];

  const find = () => {
    const found = new Map<string, HTMLElement>();
    for (const tile of el.querySelectorAll<HTMLElement>(':scope > [data-tile]')) {
      const id = tile.dataset['tile']!;
      if (found.has(id)) events.repeated(id);
      else found.set(id, tile);
    }
    return found;
  };

  return {
    get tiles() {
      return tiles;
    },
    get order() {
      return order;
    },
    firstOrder,
    ids: () => [...tiles.keys()],
    owner(target) {
      let node = target instanceof Element ? target.closest<HTMLElement>('[data-tile]') : null;
      while (node && node.parentElement !== el) node = node.parentElement?.closest<HTMLElement>('[data-tile]') ?? null;
      return node;
    },
    collect() {
      const last = tiles;
      const next = find();
      tiles = next;
      order = [...next.keys()];
      for (const [id, tile] of last) if (next.get(id) !== tile) events.removed(id, tile);
      const fresh = [...next].filter(([id, tile]) => last.get(id) !== tile);
      if (!fresh.length) return;
      const children = [...el.children];
      const known = new Set(firstOrder);
      for (const [id, tile] of fresh) {
        events.added(tile, children.indexOf(tile));
        if (!known.has(id)) firstOrder.push(id);
      }
    },
    wanted(model) {
      const next = syncOrder(model, order);
      return next.every((id, i) => id === order[i]) ? null : next;
    },
    reorder(next) {
      const doc = el.ownerDocument;
      const active = doc.activeElement;
      const parent = el as HTMLElement & { moveBefore?: (node: Node, child: Node | null) => void };
      const nodes = next.map((id) => tiles.get(id)!);
      const moving = new Set<Element>(nodes);
      const marker = doc.createComment('');
      [...el.children]
        .filter((child) => moving.has(child))
        .at(-1)!
        .after(marker);
      for (const node of nodes) {
        if (parent.moveBefore) parent.moveBefore(node, marker);
        else parent.insertBefore(node, marker);
      }
      marker.remove();
      order = [...next];
      if (active instanceof HTMLElement && el.contains(active) && doc.activeElement !== active)
        active.focus({ preventScroll: true });
    },
  };
}
