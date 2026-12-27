import { ledger } from './ledger';
import type { Ledger } from './ledger';

export interface Widget<E extends Element, O> {
  readonly element: E;
  set(options: O): this;
  destroy(): void;
}

export interface Spec {
  readonly name: string;
  readonly expected: string;
  accepts(el: Element): boolean;
}

export interface Life<E extends Element, O> extends Omit<Ledger, 'restore'> {
  readonly el: E;
  readonly id: string;
  readonly options: Readonly<O>;
  readonly signal: AbortSignal;
  on<K extends keyof HTMLElementEventMap>(
    node: EventTarget,
    type: K,
    run: (event: HTMLElementEventMap[K]) => void,
    options?: AddEventListenerOptions,
  ): void;
  on(node: EventTarget, type: string, run: (event: Event) => void, options?: AddEventListenerOptions): void;
  fail(reason: string): never;
}

export interface Built<E extends Element, O, H extends Widget<E, O>> {
  own: Omit<H, keyof Widget<E, O>>;
  apply?(changed: O): void;
}

const registry = new WeakMap<Element, Map<string, unknown>>();
let count = 0;

export const nextId = (name: string): string => `tk-${name}-${++count}`;

export const ownedBy = (name: string, el: Element): unknown => registry.get(el)?.get(name);

export const isElement = (value: unknown): value is Element =>
  typeof value === 'object' && value !== null && (value as Node).nodeType === 1;

export function fault(name: string, el: Element, reason: string): Error {
  const shown = ['type', 'id'].filter((key) => el.getAttribute(key));
  const marks = (shown.length ? shown : ['data-tk'].filter((key) => el.getAttribute(key)))
    .map((key) => ` ${key}="${el.getAttribute(key)}"`)
    .join('');
  return new Error(`tiles-kit: ${name}() on <${el.localName}${marks}>: ${reason}`);
}

export function resolveTarget(name: string, target: unknown): Element {
  if (typeof target === 'string') {
    const found = document.querySelector(target);
    if (found) return found;
    throw new TypeError(`tiles-kit: ${name}() found no element for "${target}"`);
  }
  if (isElement(target)) return target;
  const got = target === null ? 'null' : typeof target === 'object' ? 'an object' : typeof target;
  throw new TypeError(
    `tiles-kit: ${name}() needs an element, got ${got}. Check the selector and that the script runs after the markup.`,
  );
}

export function widget<E extends HTMLElement, O extends object, H extends Widget<E, O>>(
  spec: Spec,
  target: E | string,
  options: O | undefined,
  build: (life: Life<E, O>) => Built<E, O, H>,
): H {
  const { name } = spec;
  const el = resolveTarget(name, target) as E;
  const known = ownedBy(name, el) as H | undefined;
  if (known) return options ? known.set(options) : known;
  if (!spec.accepts(el)) throw fault(name, el, `needs ${spec.expected}`);

  const off = new AbortController();
  const { signal } = off;
  const { restore, ...book } = ledger();
  let merged = { ...options } as O;
  const stop = () => {
    off.abort();
    restore();
  };
  const life: Life<E, O> = {
    ...book,
    el,
    id: nextId(name),
    signal,
    get options() {
      return merged;
    },
    on: (node: EventTarget, type: string, run: (event: never) => void, how?: AddEventListenerOptions) =>
      node.addEventListener(type, run as EventListener, { ...how, signal }),
    fail(reason) {
      throw fault(name, el, reason);
    },
  };

  let built: Built<E, O, H>;
  try {
    built = build(life);
  } catch (error) {
    stop();
    throw error;
  }
  const handle: H = Object.assign(built.own, {
    element: el,
    set(next: O) {
      if (signal.aborted || !Object.keys(next).length) return handle;
      const before = merged;
      merged = { ...merged, ...next };
      try {
        built.apply?.(next);
      } catch (error) {
        merged = before;
        built.apply?.(next);
        throw error;
      }
      return handle;
    },
    destroy() {
      if (signal.aborted) return;
      registry.get(el)?.delete(name);
      stop();
    },
  }) as unknown as H;
  const names = registry.get(el) ?? new Map<string, unknown>();
  registry.set(el, names.set(name, handle));
  return handle;
}
