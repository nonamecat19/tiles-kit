import type { Corner, Cuts, Size } from '../types';
import { cutList } from './cuts';

export interface Slotted {
  id: string;
  slot?: string | undefined;
  cut?: Cuts | undefined;
}

export interface Seating<T> {
  guest: T;
  host: T;
  corner: Corner;
  size: Size;
}

export interface Seated<T> {
  seatings: Seating<T>[];
  free: T[];
}

export function seatGuests<T extends Slotted>(items: readonly T[]): Seated<T> {
  const byId = new Map(items.map((item) => [item.id, item]));
  const bySlot = new Map<string, T[]>();
  const leads: T[] = [];
  const hopefuls: T[] = [];
  for (const item of items) {
    const host = item.slot === undefined || item.slot === item.id ? undefined : byId.get(item.slot);
    if (host && cutList(host.cut).length > 0) hopefuls.push(item);
    else leads.push(item);
    if (item.slot === undefined) continue;
    const same = bySlot.get(item.slot);
    if (same) same.push(item);
    else bySlot.set(item.slot, [item]);
  }

  const seatings: Seating<T>[] = [];
  const seated = new Set<T>();
  const free = new Set<T>();
  for (const host of [...leads, ...hopefuls]) {
    if (seated.has(host)) continue;
    free.add(host);
    const corners = cutList(host.cut);
    let next = 0;
    for (const guest of bySlot.get(host.id) ?? []) {
      if (seated.has(guest) || free.has(guest)) continue;
      const spot = corners[next++];
      if (!spot) break;
      seated.add(guest);
      seatings.push({ guest, host, corner: spot[0], size: spot[1] });
    }
  }
  return { seatings, free: [...free] };
}
