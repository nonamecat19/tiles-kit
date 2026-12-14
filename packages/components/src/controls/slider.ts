import { widget } from '../shared/widget';
import type { Widget } from '../shared/widget';

export interface SliderOptions {
  format?: ((value: number) => string) | undefined;
}

export interface Slider extends Widget<HTMLInputElement, SliderOptions> {
  readonly output: HTMLElement | null;
  refresh(): this;
}

export interface SliderViewInput {
  value: number;
  min?: number | undefined;
  max?: number | undefined;
  format?: SliderOptions['format'];
}

const SPEC = {
  name: 'slider',
  expected: '<input type="range">',
  accepts: (el: Element) => el.localName === 'input' && (el as HTMLInputElement).type === 'range',
};
const WATCHED = ['value', 'valueAsNumber'] as const;
const STEPS = ['stepUp', 'stepDown'] as const;

const describe = (el: object, key: string): PropertyDescriptor | undefined => {
  for (let at: object | null = el; at; at = Object.getPrototypeOf(at) as object | null) {
    const found = Object.getOwnPropertyDescriptor(at, key);
    if (found) return found;
  }
  return undefined;
};
const shorten = (share: number) => +share.toFixed(5);
const shareOf = (value: number, min: number, max: number) =>
  max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;

export function sliderView({ value, min = 0, max = 100, format }: SliderViewInput): { share: number; text: string } {
  return { share: shorten(shareOf(value, min, max)), text: format ? format(value) : String(value) };
}

export function slider(target: HTMLInputElement | string, options?: SliderOptions): Slider {
  return widget<HTMLInputElement, SliderOptions, Slider>(SPEC, target, options, (life) => {
    const { el, id, signal, attr, on, undo } = life;
    const doc = el.ownerDocument;
    const field = el.closest<HTMLElement>('[data-tk="field"]');
    const label = field?.querySelector<HTMLLabelElement>('label') ?? null;
    const hint = field?.querySelector<HTMLElement>('[data-part="hint"]') ?? null;
    const output =
      field?.querySelector<HTMLElement>('[data-part="value"]') ??
      (el.id
        ? (el.getRootNode() as ParentNode).querySelector<HTMLElement>(`output[for~="${CSS.escape(el.id)}"]`)
        : null);

    if (!el.id) attr(el, 'id', id);
    if (label && !label.contains(el) && !label.htmlFor) attr(label, 'for', el.id);
    if (hint && !el.hasAttribute('aria-describedby')) {
      if (!hint.id) attr(hint, 'id', `${id}-hint`);
      life.refer(el, 'aria-describedby', hint.id);
    }
    if (output) {
      if (output.localName === 'output' && !output.hasAttribute('for')) attr(output, 'for', el.id);
      if (!output.hasAttribute('aria-live')) attr(output, 'aria-live', 'off');
    }

    const marks = () => {
      const next = el.nextElementSibling;
      return next?.localName === 'datalist' && next.id !== '' && next.id === el.getAttribute('list')
        ? (next as HTMLDataListElement)
        : null;
    };
    let marked: HTMLOptionElement[] = [];
    const update = () => {
      if (signal.aborted) return;
      const min = el.min === '' ? 0 : Number(el.min);
      const max = el.max === '' ? 100 : Number(el.max);
      const { format } = life.options;
      const { share, text } = sliderView({ value: el.valueAsNumber, min, max, format });
      life.style(el, '--_v', String(share));
      if (output) life.text(output, text);
      if (format) attr(el, 'aria-valuetext', text);
      const ticks = [...(marks()?.options ?? [])];
      for (const old of marked) if (!ticks.includes(old)) life.style(old, '--_at', null);
      let before = 0;
      for (const tick of ticks) {
        const at = shareOf(Number(tick.value), min, max);
        life.style(tick, '--_at', String(shorten(at - before)));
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

    const watch = new MutationObserver(update);
    watch.observe(el, { attributes: true, attributeFilter: ['min', 'max', 'step', 'value', 'list'] });
    const list = marks();
    if (list) watch.observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['value'] });
    undo(() => watch.disconnect());

    on(el, 'input', update);
    on(el, 'change', update);
    on(doc, 'reset', (e) => {
      if (e.target === el.form) setTimeout(update);
    });
    if (doc.defaultView) on(doc.defaultView, 'pageshow', update);
    update();

    return {
      own: {
        output,
        refresh() {
          update();
          return this as Slider;
        },
      },
      apply() {
        if (!life.options.format) life.reset(el, 'aria-valuetext');
        update();
      },
    };
  });
}
