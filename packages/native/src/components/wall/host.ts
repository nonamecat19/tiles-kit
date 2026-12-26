import type { HostInstance } from 'react-native';
import type { Frame } from '../../motion/index';
import { onWeb } from '../web';

interface Native {
  setNativeProps(props: object): void;
}

interface TouchMove {
  readonly cancelable: boolean;
  preventDefault(): void;
}

interface Key {
  readonly key: string;
  readonly defaultPrevented: boolean;
  readonly target: unknown;
}

interface Element {
  readonly style: Record<string, string>;
  readonly offsetWidth: number;
  contains(other: unknown): boolean;
  focus(options: { preventScroll: boolean }): void;
  scrollIntoView(options: { block: 'nearest'; inline: 'nearest' }): void;
  setAttribute(name: string, value: string): void;
  getBoundingClientRect(): { left: number; top: number };
  addEventListener(type: 'touchmove', run: (event: TouchMove) => void, options: { passive: false }): void;
  removeEventListener(type: 'touchmove', run: (event: TouchMove) => void): void;
}

interface Document {
  readonly body: unknown;
  readonly activeElement: Element | null;
  addEventListener(type: 'keydown', run: (event: Key) => void): void;
  removeEventListener(type: 'keydown', run: (event: Key) => void): void;
}

const LEAN_STEPS = 20;
const DEPTH = 900;
const page = (globalThis as unknown as { document?: Document }).document;

export const elementOf = (host: unknown): Element | null => (onWeb ? (host as Element | null) : null);

export const leanOf = (degrees: number) => Math.round(degrees * LEAN_STEPS) / LEAN_STEPS;

function styleOf({ x, y, w, h, z, scale, rx, ry }: Frame) {
  const [a, b] = [leanOf(rx), leanOf(ry)];
  const turn = a || b ? [{ perspective: DEPTH }, { rotateX: `${a}deg` }, { rotateY: `${b}deg` }] : [];
  const size = Math.abs(scale - 1) > 0.0005 ? [{ scale }] : [];
  return { width: w, height: h, zIndex: z, transform: [{ translateX: x }, { translateY: y }, ...turn, ...size] };
}

function cssOf({ x, y, scale, rx, ry }: Frame): string {
  const [a, b] = [leanOf(rx), leanOf(ry)];
  const turn = a || b ? ` perspective(${DEPTH}px) rotateX(${a}deg) rotateY(${b}deg)` : '';
  const size = Math.abs(scale - 1) > 0.0005 ? ` scale(${scale.toFixed(4)})` : '';
  return `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${turn}${size}`;
}

interface Placed {
  readonly offsetLeft?: number;
  readonly offsetParent?: unknown;
}

export function offsetOf(host: unknown): number {
  let left = 0;
  for (let one = host as Placed | null | undefined; one; one = one.offsetParent as Placed | null) {
    left += one.offsetLeft ?? 0;
  }
  return left;
}

export function cornerOf(host: unknown, then: (left: number, top: number) => void): void {
  (host as HostInstance | null | undefined)?.measure((_x, _y, _w, _h, left, top) => then(left, top));
}

export function place(host: unknown, frame: Frame, last: Frame | null): void {
  const el = elementOf(host);
  if (!el) {
    (host as Native | null)?.setNativeProps({ style: styleOf(frame) });
    return;
  }
  el.style['transform'] = cssOf(frame);
  if (last?.w !== frame.w) el.style['width'] = `${frame.w.toFixed(2)}px`;
  if (last?.h !== frame.h) el.style['height'] = `${frame.h.toFixed(2)}px`;
  if (last?.z !== frame.z) el.style['zIndex'] = String(frame.z);
}

export function moveTo(host: unknown, x: number, y: number): void {
  const el = elementOf(host);
  if (el) el.style['transform'] = `translate3d(${x}px,${y}px,0)`;
  else (host as Native | null)?.setNativeProps({ style: { transform: [{ translateX: x }, { translateY: y }] } });
}

export function trace(pen: unknown, d: string): void {
  if (onWeb) (pen as { elementRef: { current: Element | null } }).elementRef.current?.setAttribute('d', d);
  else (pen as Native).setNativeProps({ d });
}

export function clip(host: unknown, d: string): void {
  const el = elementOf(host);
  if (el) el.style['clipPath'] = `path("${d}")`;
}

export function holdTouches(host: unknown, isHeld: () => boolean): () => void {
  const el = elementOf(host);
  if (!el) return () => {};
  const stop = (event: TouchMove) => {
    if (isHeld() && event.cancelable) event.preventDefault();
  };
  el.addEventListener('touchmove', stop, { passive: false });
  return () => el.removeEventListener('touchmove', stop);
}

export function onEscape(host: unknown, run: () => void): () => void {
  const el = elementOf(host);
  if (!el || !page) return () => {};
  const press = ({ key, defaultPrevented, target }: Key) => {
    if (key === 'Escape' && !defaultPrevented && (target === page.body || el.contains(target))) run();
  };
  page.addEventListener('keydown', press);
  return () => page.removeEventListener('keydown', press);
}

export interface FocusKeeper {
  enter(room: unknown, tile: unknown): void;
  leave(): void;
}

export function createFocusKeeper(): FocusKeeper {
  let back: Element | null = null;
  return {
    enter(room, tile) {
      const [el, wall] = [elementOf(tile), elementOf(room)];
      const active = page?.activeElement;
      if (!el || !active || !wall?.contains(active) || el.contains(active)) return;
      back = active;
      el.focus({ preventScroll: true });
    },
    leave() {
      back?.focus({ preventScroll: true });
      back = null;
    },
  };
}
