export type Side = 'top' | 'bottom' | 'left' | 'right';
export type Align = 'start' | 'center' | 'end';

export interface Edges {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface Spot {
  left: number;
  top: number;
  room: number;
}

export interface Wish {
  side: Side;
  align: Align;
  gap: number;
  rtl: boolean;
}

export const GAP = 8;
const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

export function readSide(el: HTMLElement, rtl: boolean, fallback: Side): Side {
  const wish = el.dataset['side'];
  if (wish === 'top' || wish === 'bottom') return wish;
  if (wish === 'start') return rtl ? 'right' : 'left';
  if (wish === 'end') return rtl ? 'left' : 'right';
  return fallback;
}

export function spot(at: Edges, w: number, h: number, wish: Wish, wide: number, high: number): Spot {
  const { gap, rtl } = wish;
  const space: Record<Side, number> = {
    top: at.top - gap - GAP,
    bottom: high - at.bottom - gap - GAP,
    left: at.left - gap - GAP,
    right: wide - at.right - gap - GAP,
  };
  const free = (side: Side) => space[side] - (side === 'top' || side === 'bottom' ? h : w);
  const order: Side[] = [wish.side, OPPOSITE[wish.side], 'top', 'bottom'];
  const side =
    order.find((one) => free(one) >= 0) ?? order.reduce((best, one) => (free(one) > free(best) ? one : best));
  const across = side === 'top' || side === 'bottom';
  const clamp = (v: number, size: number, limit: number) => Math.max(GAP, Math.min(v, limit - size - GAP));
  const along = (from: number, to: number, size: number, flip: boolean) =>
    wish.align === 'center' ? (from + to - size) / 2 : (wish.align === 'start') !== flip ? from : to - size;
  const height = across ? Math.min(h, Math.max(0, space[side])) : h;
  return {
    left: across
      ? clamp(along(at.left, at.right, w, rtl), w, wide)
      : side === 'left'
        ? at.left - gap - w
        : at.right + gap,
    top: across
      ? side === 'top'
        ? at.top - gap - height
        : at.bottom + gap
      : clamp(along(at.top, at.bottom, h, false), h, high),
    room: across ? Math.max(0, space[side]) : high - 2 * GAP,
  };
}

export function isAway(node: Element): boolean {
  const box = node.getBoundingClientRect();
  return (
    !node.isConnected ||
    (box.width === 0 && box.height === 0) ||
    box.bottom < 0 ||
    box.right < 0 ||
    box.top > innerHeight ||
    box.left > innerWidth
  );
}
