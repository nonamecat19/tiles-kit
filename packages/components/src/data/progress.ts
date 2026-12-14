import { numberWriter } from '../shared/numbers';
import type { NumberFormat } from '../shared/numbers';
import { widget } from '../shared/widget';
import type { Widget } from '../shared/widget';

export interface ProgressOptions {
  value?: number | null | undefined;
  max?: number | undefined;
  format?: NumberFormat<[value: number, max: number]> | undefined;
  locale?: string | undefined;
  waiting?: string | undefined;
}

export interface Progress extends Widget<HTMLElement, ProgressOptions> {
  readonly value: number | null;
  readonly max: number;
}

export interface ProgressView {
  value: number | null;
  max: number;
  share: number | null;
  text: string;
}

type Write = (value: number, max: number) => string;

const SPEC = {
  name: 'progress',
  expected: '<progress> or an element with role="progressbar"',
  accepts: (el: Element) => el.localName === 'progress' || el.getAttribute('role') === 'progressbar',
};

const writer = ({ format = { style: 'percent', maximumFractionDigits: 0 }, locale }: ProgressOptions): Write => {
  if (typeof format === 'function') return format;
  const write = numberWriter(format, locale);
  return format.style === 'percent' ? (value, max) => write(value / max) : write;
};

const view = ({ value, max = 100, waiting = '' }: ProgressOptions, write: Write): ProgressView => {
  const top = max > 0 ? max : 1;
  const now = value == null || !Number.isFinite(value) ? null : Math.min(top, Math.max(0, value));
  return {
    value: now,
    max: top,
    share: now === null ? null : now / top,
    text: now === null ? waiting : write(now, top),
  };
};

export const progressView = (options: ProgressOptions): ProgressView => view(options, writer(options));

export function progress(target: HTMLElement | string, options?: ProgressOptions): Progress {
  return widget<HTMLElement, ProgressOptions, Progress>(SPEC, target, options, (life) => {
    const { el, attr } = life;
    const native = el.localName === 'progress' ? (el as HTMLProgressElement) : null;
    const out =
      (native ? el.closest('[data-tk="measure"]') : el)?.querySelector<HTMLElement>('[data-part="value"]') ?? null;
    const read = (name: string): number | null => {
      const raw = el.getAttribute(name);
      const n = raw === null ? NaN : Number(raw);
      return Number.isFinite(n) ? n : null;
    };
    const markup = native
      ? { value: native.hasAttribute('value') ? native.value : null, max: native.max }
      : { value: read('aria-valuenow'), max: read('aria-valuemax') ?? 100 };
    const write = () =>
      writer({
        ...life.options,
        locale: life.options.locale ?? (el.ownerDocument.documentElement.lang || undefined),
      });
    let words = write();
    let now: ProgressView;

    const render = () => {
      const { value = markup.value, max = markup.max, waiting } = life.options;
      now = view({ value, max, waiting }, words);
      const at = now.value === null ? null : String(now.value);
      if (native) {
        attr(el, 'max', String(now.max));
        attr(el, 'value', at);
      } else {
        attr(el, 'aria-valuemin', '0');
        attr(el, 'aria-valuemax', String(now.max));
        attr(el, 'aria-valuenow', at);
      }
      life.style(el, '--tk-progress', now.share === null ? null : String(now.share));
      attr(el, 'aria-valuetext', now.text || null);
      if (out) life.text(out, now.text);
    };
    render();

    return {
      own: {
        get value() {
          return now.value;
        },
        get max() {
          return now.max;
        },
      },
      apply(changed) {
        if ('format' in changed || 'locale' in changed) words = write();
        render();
      },
    };
  });
}
