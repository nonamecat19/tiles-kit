import { syncOrder } from '../../arrangement/model';
import type { Model } from '../../arrangement/model';
import type { Frame } from '../../motion/index';
import type { TileSpec } from '../../plan/types';

export interface Member {
  readonly id: string;
  readonly entry: string;
  host(): unknown;
  spec(): TileSpec;
  name(): string;
  paint(frame: Frame, all: boolean): void;
}

export interface Members {
  readonly tiles: ReadonlyMap<string, Member>;
  readonly ids: readonly string[];
  readonly firstOrder: readonly string[];
  readonly repeated: ReadonlySet<string>;
  add(member: Member): () => void;
  collect(entries: readonly string[]): void;
  isAlt(id: string): boolean;
  entriesIn(order: readonly string[]): string[];
}

const ALT = 3;

export function createMembers(): Members {
  const joined = new Set<Member>();
  const alts = new Map<string, boolean>();
  const firstOrder: string[] = [];
  let tiles = new Map<string, Member>();
  let repeated = new Set<string>();
  return {
    get tiles() {
      return tiles;
    },
    get ids() {
      return [...tiles.keys()];
    },
    get repeated() {
      return repeated;
    },
    firstOrder,
    add(member) {
      joined.add(member);
      return () => joined.delete(member);
    },
    collect(entries) {
      const places = new Map(entries.map((entry, i) => [entry, i]));
      const placeOf = ({ entry }: Member) => places.get(entry) ?? entries.length;
      tiles = new Map();
      repeated = new Set();
      for (const member of [...joined].sort((a, b) => placeOf(a) - placeOf(b))) {
        if (tiles.has(member.id)) repeated.add(member.id);
        else tiles.set(member.id, member);
      }
      for (const id of alts.keys()) if (!tiles.has(id)) alts.delete(id);
      [...tiles.keys()].forEach((id, i) => {
        if (!alts.has(id)) alts.set(id, i % ALT === 0);
        if (!firstOrder.includes(id)) firstOrder.push(id);
      });
    },
    isAlt: (id) => alts.get(id) ?? false,
    entriesIn: (order) => [...new Set(order.flatMap((id) => tiles.get(id)?.entry ?? []))],
  };
}

export const orderOf = (model: Model, members: Members): string[] => syncOrder(model, members.ids);
