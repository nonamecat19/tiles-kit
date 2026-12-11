export interface TextareaOptions {
  max?: number;
  text?: (used: number, max: number | null) => string;
}

export interface Textarea {
  readonly element: HTMLTextAreaElement;
  update(): void;
  destroy(): void;
}

const areas = new WeakMap<HTMLTextAreaElement, Textarea>();
const PAUSE = 1000;

const plural = (n: number) => `${n} ${n === 1 ? 'character' : 'characters'}`;
const describe = (used: number, max: number | null) => {
  if (max === null) return plural(used);
  return used > max ? `${plural(used - max)} too many` : `${plural(max - used)} left`;
};

export function textarea(el: HTMLTextAreaElement, options: TextareaOptions = {}): Textarea {
  const known = areas.get(el);
  if (known) return known;

  const doc = el.ownerDocument;
  const off = new AbortController();
  const signal = off.signal;
  const max = options.max ?? (el.maxLength >= 0 ? el.maxLength : null);
  const text = options.text ?? describe;
  const count = el.closest('[data-tk="field"]')?.querySelector<HTMLElement>('[data-part="count"]') ?? null;
  const written = count?.textContent ?? '';
  const say = count ? doc.createElement('span') : null;
  const height = el.style.height;
  const grows = !CSS.supports('field-sizing', 'content');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let mine = '';
  let ours: string | null = null;
  let width = 0;
  let held = false;

  if (count && say) {
    say.setAttribute('data-part', 'say');
    say.setAttribute('role', 'status');
    count.after(say);
  }

  const fit = () => {
    if (!grows || held || !el.isConnected) return;
    el.style.height = 'auto';
    const css = getComputedStyle(el);
    el.style.height = `${el.scrollHeight + parseFloat(css.borderTopWidth) + parseFloat(css.borderBottomWidth)}px`;
    ours = el.style.height;
  };
  const limit = () => {
    const used = el.value.length;
    const over = max !== null && used > max;
    const message = over ? text(used, max) : '';
    if (message || (mine && el.validationMessage === mine)) el.setCustomValidity(message);
    mine = message;
    if (!count) return;
    const next = text(used, max);
    if (count.textContent !== next) count.textContent = next;
    count.toggleAttribute('data-over', over);
  };
  const update = () => {
    if (signal.aborted) return;
    limit();
    fit();
  };

  const api: Textarea = {
    element: el,
    update,
    destroy() {
      if (signal.aborted) return;
      off.abort();
      clearTimeout(timer);
      watch?.disconnect();
      if (mine && el.validationMessage === mine) el.setCustomValidity('');
      if (grows) {
        el.style.height = height;
        if (el.getAttribute('style') === '') el.removeAttribute('style');
      }
      say?.remove();
      if (count) {
        count.textContent = written;
        count.removeAttribute('data-over');
      }
      areas.delete(el);
    },
  };

  el.addEventListener(
    'input',
    () => {
      update();
      if (!say) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        say.textContent = text(el.value.length, max);
      }, PAUSE);
    },
    { signal, capture: true },
  );
  doc.addEventListener(
    'reset',
    (e) => {
      if (e.target !== el.form) return;
      clearTimeout(timer);
      if (say) say.textContent = '';
      setTimeout(update);
    },
    { signal },
  );

  const watch = grows
    ? new ResizeObserver(() => {
        if (ours !== null && el.style.height !== ours) held = true;
        if (el.clientWidth === width) return;
        width = el.clientWidth;
        fit();
      })
    : null;
  watch?.observe(el);

  update();
  areas.set(el, api);
  return api;
}
