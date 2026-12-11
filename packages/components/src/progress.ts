export interface ProgressOptions {
  format?: Intl.NumberFormatOptions | ((value: number, max: number) => string);
  locale?: string;
  waiting?: string;
}

export interface Progress {
  readonly element: HTMLElement;
  readonly value: number | null;
  set(value: number | null, max?: number): void;
  destroy(): void;
}

const known = new WeakMap<HTMLElement, Progress>();
const NAMES = ['value', 'max', 'aria-valuenow', 'aria-valuemin', 'aria-valuemax', 'aria-valuetext'];

export function progress(el: HTMLElement, options: ProgressOptions = {}): Progress {
  const old = known.get(el);
  if (old) return old;
  const native = el instanceof HTMLProgressElement ? el : null;
  if (!native && el.getAttribute('role') !== 'progressbar')
    throw new Error('tiles-kit: progress needs a <progress> or an element with role="progressbar"');

  const format = options.format ?? { style: 'percent', maximumFractionDigits: 0 };
  const locale = options.locale ?? (el.ownerDocument.documentElement.lang || undefined);
  const numbers = typeof format === 'function' ? null : new Intl.NumberFormat(locale, format);
  const share = typeof format !== 'function' && format.style === 'percent';
  const out =
    (native ? el.closest('[data-tk="measure"]') : el)?.querySelector<HTMLElement>('[data-part="value"]') ?? null;
  const text = out?.textContent ?? '';
  const before = NAMES.map((name) => [name, el.getAttribute(name)] as const);
  const painted = el.style.getPropertyValue('--tk-progress');
  const styled = el.hasAttribute('style');
  let now: number | null = null;
  let top = 100;

  const restore = (name: string, value: string | null) => {
    if (value === null) el.removeAttribute(name);
    else el.setAttribute(name, value);
  };
  const read = (name: string): number | null => {
    const raw = el.getAttribute(name);
    const n = raw === null ? NaN : Number(raw);
    return Number.isFinite(n) ? n : null;
  };

  const api: Progress = {
    element: el,
    get value() {
      return now;
    },
    set(value, max = top) {
      if (known.get(el) !== api) return;
      top = max > 0 ? max : 1;
      now = value === null || !Number.isFinite(value) ? null : Math.min(top, Math.max(0, value));
      const at = now === null ? null : String(now);
      if (native) {
        native.max = top;
        restore('value', at);
      } else {
        el.setAttribute('aria-valuemin', '0');
        el.setAttribute('aria-valuemax', String(top));
        restore('aria-valuenow', at);
      }
      if (now === null) el.style.removeProperty('--tk-progress');
      else el.style.setProperty('--tk-progress', String(now / top));
      const words =
        now === null
          ? (options.waiting ?? '')
          : typeof format === 'function'
            ? format(now, top)
            : numbers!.format(share ? now / top : now);
      restore('aria-valuetext', words || null);
      if (out && out.textContent !== words) out.textContent = words;
    },
    destroy() {
      if (known.get(el) !== api) return;
      known.delete(el);
      for (const [name, value] of before) restore(name, value);
      if (painted) el.style.setProperty('--tk-progress', painted);
      else el.style.removeProperty('--tk-progress');
      if (!styled) el.removeAttribute('style');
      if (out) out.textContent = text;
    },
  };

  known.set(el, api);
  if (native) api.set(native.hasAttribute('value') ? native.value : null, native.max);
  else api.set(read('aria-valuenow'), read('aria-valuemax') ?? 100);
  return api;
}
