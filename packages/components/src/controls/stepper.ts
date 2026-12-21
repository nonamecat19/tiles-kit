import { widget } from '../shared/widget';
import type { Widget } from '../shared/widget';
import { tell, watchValue, write } from './value';

export type StepperOptions = Record<never, never>;

export interface Stepper extends Widget<HTMLElement, StepperOptions> {
  readonly control: HTMLInputElement;
  refresh(): this;
}

type Way = 'stepUp' | 'stepDown';

const SPEC = { name: 'stepper', expected: 'an HTML element', accepts: () => true };
const PARTS = [
  ['less', 'stepDown'],
  ['more', 'stepUp'],
] as const;

export function stepper(target: HTMLElement | string, options?: StepperOptions): Stepper {
  return widget<HTMLElement, StepperOptions, Stepper>(SPEC, target, options, (life) => {
    const { el, signal, attr, on, undo } = life;
    const control = el.querySelector<HTMLInputElement>('input[type="number"]');
    if (!control) return life.fail('needs an <input type="number"> inside');

    const next = (way: Way): string => {
      const probe = control.cloneNode() as HTMLInputElement;
      if (probe.step === 'any') probe.step = '1';
      probe.value = control.value;
      probe[way]();
      return probe.value;
    };
    const free = (way: Way) => !control.matches(':disabled') && !control.readOnly && next(way) !== control.value;
    const buttons = PARTS.flatMap(([part, way]) => {
      const button = el.querySelector<HTMLButtonElement>(`[data-part="${part}"]`);
      return button ? [{ button, way }] : [];
    });
    const update = () => {
      if (signal.aborted) return;
      for (const { button, way } of buttons) attr(button, 'aria-disabled', free(way) ? null : 'true');
    };

    for (const { button, way } of buttons) {
      attr(button, 'tabindex', '-1');
      on(button, 'click', () => {
        if (!free(way)) return;
        write(control, next(way));
        tell(control, 'input', 'change');
      });
    }
    const watch = new MutationObserver(update);
    watch.observe(control, {
      attributes: true,
      attributeFilter: ['min', 'max', 'step', 'value', 'disabled', 'readonly'],
    });
    undo(() => watch.disconnect());
    watchValue(life, control, update);
    update();

    return {
      own: {
        control,
        refresh() {
          update();
          return this as Stepper;
        },
      },
    };
  });
}
