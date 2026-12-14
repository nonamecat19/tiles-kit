import { widget } from '../shared/widget';
import type { Widget } from '../shared/widget';
import { setReason } from './validity';

export interface TextareaOptions {
  max?: number | undefined;
  text?: ((used: number, max: number | null) => string) | undefined;
}

export interface Textarea extends Widget<HTMLTextAreaElement, TextareaOptions> {
  refresh(): this;
}

const SPEC = { name: 'textarea', expected: '<textarea>', accepts: (el: Element) => el.localName === 'textarea' };
const PAUSE = 1000;

const plural = (n: number) => `${n} ${n === 1 ? 'character' : 'characters'}`;
const describe = (used: number, max: number | null) => {
  if (max === null) return plural(used);
  return used > max ? `${plural(used - max)} too many` : `${plural(max - used)} left`;
};

export function textarea(target: HTMLTextAreaElement | string, options?: TextareaOptions): Textarea {
  return widget<HTMLTextAreaElement, TextareaOptions, Textarea>(SPEC, target, options, (life) => {
    const { el, signal } = life;
    const doc = el.ownerDocument;
    const count = el.closest('[data-tk="field"]')?.querySelector<HTMLElement>('[data-part="count"]') ?? null;
    const say = count ? doc.createElement('span') : null;
    const grows = !CSS.supports('field-sizing', 'content');
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ours: string | null = null;
    let width = 0;
    let held = false;

    const max = () => life.options.max ?? (el.maxLength >= 0 ? el.maxLength : null);
    const text = (used: number, most: number | null) => (life.options.text ?? describe)(used, most);

    if (count && say) {
      say.setAttribute('data-part', 'say');
      say.setAttribute('role', 'status');
      count.after(say);
      life.undo(() => say.remove());
    }

    const fit = () => {
      if (!grows || held || !el.isConnected) return;
      life.style(el, 'height', 'auto');
      const css = getComputedStyle(el);
      const { scrollHeight } = el;
      life.style(
        el,
        'height',
        `${scrollHeight + parseFloat(css.borderTopWidth) + parseFloat(css.borderBottomWidth)}px`,
      );
      ours = el.style.height;
    };
    const limit = () => {
      const used = el.value.length;
      const most = max();
      const over = most !== null && used > most;
      setReason(el, 'limit', over ? text(used, most) || null : null);
      if (!count) return;
      life.text(count, text(used, most));
      life.attr(count, 'data-over', over ? '' : null);
    };
    const update = () => {
      if (signal.aborted) return;
      limit();
      fit();
    };
    life.undo(() => {
      clearTimeout(timer);
      setReason(el, 'limit', null);
    });

    life.on(
      el,
      'input',
      () => {
        update();
        if (!say) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          say.textContent = text(el.value.length, max());
        }, PAUSE);
      },
      { capture: true },
    );
    life.on(doc, 'reset', (e) => {
      if (e.target !== el.form) return;
      clearTimeout(timer);
      if (say) say.textContent = '';
      setTimeout(update);
    });

    if (grows) {
      const watch = new ResizeObserver(() => {
        if (ours !== null && el.style.height !== ours) held = true;
        if (el.clientWidth === width) return;
        width = el.clientWidth;
        fit();
      });
      watch.observe(el);
      life.undo(() => watch.disconnect());
    }
    update();

    return {
      own: {
        refresh() {
          update();
          return this as Textarea;
        },
      },
      apply: update,
    };
  });
}
