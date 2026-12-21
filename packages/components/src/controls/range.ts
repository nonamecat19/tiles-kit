import { widget } from '../shared/widget';
import type { Widget } from '../shared/widget';
import { sliderView } from './slider';
import { tell, watchValue, write } from './value';

export interface RangeOptions {
  gap?: number | undefined;
  format?: ((value: number) => string) | undefined;
  text?: ((low: number, high: number) => string) | undefined;
}

export interface Range extends Widget<HTMLElement, RangeOptions> {
  readonly values: readonly [low: number, high: number];
  readonly output: HTMLElement | null;
  refresh(): this;
}

export interface RangeViewInput extends Omit<RangeOptions, 'gap'> {
  value: readonly [low: number, high: number];
  min?: number | undefined;
  max?: number | undefined;
}

interface Drag {
  pointer: number;
  thumb: 0 | 1 | null;
  from: number;
  shift: number;
  moved: boolean;
}

const SPEC = { name: 'range', expected: 'an HTML element', accepts: () => true };
const SLACK = 3;

export function rangeView({ value, min, max, format, text }: RangeViewInput): {
  shares: [low: number, high: number];
  texts: [low: string, high: string];
  text: string;
} {
  const [low, high] = value.map((one) => sliderView({ value: one, min, max, format })) as [
    ReturnType<typeof sliderView>,
    ReturnType<typeof sliderView>,
  ];
  return {
    shares: [low.share, high.share],
    texts: [low.text, high.text],
    text: text ? text(value[0], value[1]) : `${low.text} – ${high.text}`,
  };
}

export function range(target: HTMLElement | string, options?: RangeOptions): Range {
  return widget<HTMLElement, RangeOptions, Range>(SPEC, target, options, (life) => {
    const { el, signal, attr, on, undo } = life;
    const inputs = [...el.querySelectorAll<HTMLInputElement>(':scope>input[type="range"]')];
    if (inputs.length !== 2) return life.fail('needs two children <input type="range">');
    const [low, high] = inputs as [HTMLInputElement, HTMLInputElement];
    const output = el.closest('[data-tk="field"]')?.querySelector<HTMLElement>('[data-part="value"]') ?? null;
    if (output) {
      if (!output.hasAttribute('aria-live')) attr(output, 'aria-live', 'off');
    }

    const limits = () => ({
      min: low.min === '' ? 0 : Number(low.min),
      max: low.max === '' ? 100 : Number(low.max),
    });
    const values = (): [number, number] => [low.valueAsNumber, high.valueAsNumber];
    const update = () => {
      if (signal.aborted) return;
      const { format, text } = life.options;
      const view = rangeView({ value: values(), ...limits(), format, text });
      inputs.forEach((input, i) => {
        life.style(input, '--_v', String(view.shares[i]));
        if (format) attr(input, 'aria-valuetext', view.texts[i]!);
      });
      life.style(el, '--_lo', String(Math.min(...view.shares)));
      life.style(el, '--_hi', String(Math.max(...view.shares)));
      if (output) life.text(output, view.text);
    };
    const hold = (thumb: 0 | 1) => {
      const input = inputs[thumb]!;
      const { min, max } = limits();
      const gap = Math.max(0, life.options.gap ?? 0);
      const limit = thumb ? low.valueAsNumber + gap : high.valueAsNumber - gap;
      const isOver = () => (limit - input.valueAsNumber) * (thumb ? 1 : -1) > (max - min) * 1e-9;
      if (!isOver()) return;
      write(input, String(limit));
      if (!isOver() || input.step === 'any') return;
      if (thumb) input.stepUp();
      else input.stepDown();
    };

    let drag: Drag | null = null;
    const pad = () => parseFloat(getComputedStyle(low).getPropertyValue('--_sl-pad')) || 0;
    const shareAt = (x: number) => {
      const box = low.getBoundingClientRect();
      const inset = pad();
      const share = (x - box.left - inset) / Math.max(1, box.width - 2 * inset);
      return getComputedStyle(el).direction === 'rtl' ? 1 - share : share;
    };
    const place = (thumb: 0 | 1, share: number) => {
      const input = inputs[thumb]!;
      const before = input.value;
      const { min, max } = limits();
      write(input, String(min + Math.min(1, Math.max(0, share)) * (max - min)));
      hold(thumb);
      if (input.value === before) return;
      drag!.moved = true;
      tell(input, 'input');
    };
    const grab = (thumb: 0 | 1) => {
      drag!.thumb = thumb;
      inputs[thumb]!.focus({ preventScroll: true });
    };

    on(el, 'pointerdown', (e) => {
      if (e.button !== 0 || drag || inputs.some((input) => input.matches(':disabled'))) return;
      const at = shareAt(e.clientX);
      const size = (2 * pad()) / Math.max(1, low.getBoundingClientRect().width - 2 * pad());
      const shares = rangeView({ value: values(), ...limits() }).shares;
      const away = shares.map((share) => Math.abs(share - at)) as [number, number];
      const isMet = away[0] <= size / 2 && away[1] <= size / 2;
      const near = away[0] === away[1] ? (at > shares[1] ? 1 : 0) : away[0] < away[1] ? 0 : 1;
      drag = { pointer: e.pointerId, thumb: null, from: e.clientX, shift: 0, moved: false };
      el.setPointerCapture(e.pointerId);
      if (isMet) return;
      if (away[near] <= size / 2) drag.shift = shares[near] - at;
      grab(near);
      place(near, at + drag.shift);
    });
    on(el, 'mousedown', (e) => e.preventDefault());
    on(el, 'pointermove', (e) => {
      if (e.pointerId !== drag?.pointer) return;
      if (drag.thumb === null) {
        if (Math.abs(e.clientX - drag.from) < SLACK) return;
        const start = shareAt(drag.from);
        const thumb = shareAt(e.clientX) > start ? 1 : 0;
        drag.shift = rangeView({ value: values(), ...limits() }).shares[thumb] - start;
        grab(thumb);
      }
      place(drag.thumb!, shareAt(e.clientX) + drag.shift);
    });
    const drop = (e: PointerEvent) => {
      if (e.pointerId !== drag?.pointer) return;
      const { thumb, moved } = drag;
      drag = null;
      if (thumb === null) high.focus({ preventScroll: true });
      else if (moved) tell(inputs[thumb]!, 'change');
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) on(el, type, drop);

    on(
      el,
      'input',
      (e) => {
        const thumb = inputs.indexOf(e.target as HTMLInputElement);
        if (thumb >= 0) hold(thumb as 0 | 1);
      },
      { capture: true },
    );
    const watch = new MutationObserver(update);
    for (const input of inputs) {
      watchValue(life, input, update);
      watch.observe(input, { attributes: true, attributeFilter: ['min', 'max', 'step', 'value'] });
    }
    undo(() => watch.disconnect());
    attr(el, 'data-live', '');
    if (!el.hasAttribute('role')) attr(el, 'role', 'group');
    update();

    return {
      own: {
        output,
        get values() {
          return values();
        },
        refresh() {
          update();
          return this as unknown as Range;
        },
      },
      apply() {
        if (!life.options.format) for (const input of inputs) life.reset(input, 'aria-valuetext');
        update();
      },
    };
  });
}
