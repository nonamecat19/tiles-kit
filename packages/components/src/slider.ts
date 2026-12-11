export interface SliderOptions {
  format?: (value: number) => string;
}

export interface Slider {
  readonly element: HTMLInputElement;
  readonly output: HTMLElement | null;
  update(): void;
  destroy(): void;
}

const sliders = new WeakMap<HTMLInputElement, Slider>();
let count = 0;

const WATCHED = ['value', 'valueAsNumber'] as const;
const STEPS = ['stepUp', 'stepDown'] as const;

const describe = (el: object, key: string): PropertyDescriptor | undefined => {
  for (let at: object | null = el; at; at = Object.getPrototypeOf(at) as object | null) {
    const found = Object.getOwnPropertyDescriptor(at, key);
    if (found) return found;
  }
  return undefined;
};

export function slider(el: HTMLInputElement, options: SliderOptions = {}): Slider {
  const known = sliders.get(el);
  if (known) return known;
  if (el.type !== 'range') throw new Error('tiles-kit: a slider needs an <input type="range">');

  const uid = `tk-slider-${++count}`;
  const doc = el.ownerDocument;
  const off = new AbortController();
  const signal = off.signal;
  const field = el.closest<HTMLElement>('[data-tk="field"]');
  const label = field?.querySelector<HTMLLabelElement>('label') ?? null;
  const hint = field?.querySelector<HTMLElement>('[data-part="hint"]') ?? null;
  const output =
    field?.querySelector<HTMLElement>('[data-part="value"]') ??
    (el.id ? (el.getRootNode() as ParentNode).querySelector<HTMLElement>(`output[for~="${CSS.escape(el.id)}"]`) : null);
  const undo: (() => void)[] = [];

  const put = (node: Element, name: string, value: string) => {
    const old = node.getAttribute(name);
    undo.push(() => (old === null ? node.removeAttribute(name) : node.setAttribute(name, old)));
    node.setAttribute(name, value);
  };
  const style = (node: HTMLElement, name: string, value: string) => {
    if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value);
  };
  const unstyle = (node: HTMLElement, name: string) => {
    node.style.removeProperty(name);
    if (node.getAttribute('style') === '') node.removeAttribute('style');
  };

  if (!el.id) put(el, 'id', uid);
  if (label && !label.contains(el) && !label.htmlFor) put(label, 'for', el.id);
  if (hint && !el.hasAttribute('aria-describedby')) {
    if (!hint.id) put(hint, 'id', `${uid}-hint`);
    put(el, 'aria-describedby', hint.id);
  }
  if (output) {
    const text = output.textContent;
    undo.push(() => void (output.textContent = text));
    if (output.localName === 'output' && !output.hasAttribute('for')) put(output, 'for', el.id);
    if (!output.hasAttribute('aria-live')) put(output, 'aria-live', 'off');
  }
  if (options.format) put(el, 'aria-valuetext', '');

  const marks = () => {
    const next = el.nextElementSibling;
    return next?.localName === 'datalist' && next.id !== '' && next.id === el.getAttribute('list')
      ? (next as HTMLDataListElement)
      : null;
  };
  let marked: HTMLElement[] = [];
  const update = () => {
    if (signal.aborted) return;
    const min = el.min === '' ? 0 : Number(el.min);
    const max = el.max === '' ? 100 : Number(el.max);
    const part = (value: number) => (max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0);
    const short = (share: number) => String(+share.toFixed(5));
    const value = el.valueAsNumber;
    style(el, '--_v', short(part(value)));
    const text = options.format ? options.format(value) : String(value);
    if (output && output.textContent !== text) output.textContent = text;
    if (options.format && el.getAttribute('aria-valuetext') !== text) el.setAttribute('aria-valuetext', text);
    const ticks = marks() ? [...marks()!.options] : [];
    for (const old of marked) if (!ticks.includes(old as HTMLOptionElement)) unstyle(old, '--_at');
    let before = 0;
    for (const tick of ticks) {
      const at = part(Number(tick.value));
      style(tick, '--_at', short(at - before));
      before = at;
    }
    marked = ticks;
  };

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
    undo.push(() => {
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
    undo.push(() => {
      if (el[key] === mine) delete (el as Partial<HTMLInputElement>)[key];
    });
  }

  const watch = new MutationObserver(update);
  watch.observe(el, { attributes: true, attributeFilter: ['min', 'max', 'step', 'value', 'list'] });
  const list = marks();
  if (list) watch.observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['value'] });

  el.addEventListener('input', update, { signal });
  el.addEventListener('change', update, { signal });
  doc.addEventListener(
    'reset',
    (e) => {
      if (e.target === el.form) setTimeout(update);
    },
    { signal },
  );
  doc.defaultView?.addEventListener('pageshow', update, { signal });

  const api: Slider = {
    element: el,
    output,
    update,
    destroy() {
      if (signal.aborted) return;
      off.abort();
      watch.disconnect();
      unstyle(el, '--_v');
      for (const tick of marked) unstyle(tick, '--_at');
      for (const back of undo.reverse()) back();
      sliders.delete(el);
    },
  };
  update();
  sliders.set(el, api);
  return api;
}
