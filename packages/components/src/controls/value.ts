import type { Life } from '../shared/widget';

const WATCHED = ['value', 'valueAsNumber'] as const;
const STEPS = ['stepUp', 'stepDown'] as const;

const describe = (el: object, key: string): PropertyDescriptor | undefined => {
  for (let at: object | null = el; at; at = Object.getPrototypeOf(at) as object | null) {
    const found = Object.getOwnPropertyDescriptor(at, key);
    if (found) return found;
  }
  return undefined;
};

export function watchValue(
  { on, undo }: Pick<Life<HTMLElement, object>, 'on' | 'undo'>,
  el: HTMLInputElement,
  update: () => void,
): void {
  const doc = el.ownerDocument;
  for (const key of WATCHED) {
    const own = Object.getOwnPropertyDescriptor(el, key);
    const base = describe(el, key);
    if (!base?.get || !base.set || own?.configurable === false) continue;
    const { get, set } = base;
    const mine = {
      configurable: true,
      enumerable: base.enumerable ?? true,
      get: () => get.call(el) as unknown,
      set: (next: unknown) => {
        set.call(el, next);
        update();
      },
    };
    Object.defineProperty(el, key, mine);
    undo(() => {
      if (Object.getOwnPropertyDescriptor(el, key)?.set !== mine.set) return;
      if (own) Object.defineProperty(el, key, own);
      else delete (el as Partial<HTMLInputElement>)[key];
    });
  }
  for (const key of STEPS) {
    if (Object.hasOwn(el, key)) continue;
    const base = el[key];
    const mine = (by?: number) => {
      base.call(el, by);
      update();
    };
    el[key] = mine;
    undo(() => {
      if (el[key] === mine) delete (el as Partial<HTMLInputElement>)[key];
    });
  }

  on(el, 'input', update);
  on(el, 'change', update);
  on(doc, 'reset', (e) => {
    if (e.target === el.form) setTimeout(update);
  });
  if (doc.defaultView) on(doc.defaultView, 'pageshow', update);
}

export function write(el: HTMLInputElement, value: string): void {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value);
}

export function tell(el: HTMLElement, ...types: ('input' | 'change')[]): void {
  for (const type of types) el.dispatchEvent(new Event(type, { bubbles: true }));
}
