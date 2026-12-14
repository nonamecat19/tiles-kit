import { widget } from '../shared/widget';
import type { Widget } from '../shared/widget';
import { setReason } from './validity';
import type { FieldControl } from './validity';

export type { FieldControl };

export interface FieldOptions {
  message?: ((control: FieldControl) => string) | undefined;
}

export interface Field extends Widget<HTMLElement, FieldOptions> {
  readonly control: FieldControl;
  check(): boolean;
  setError(message: string | null): void;
}

const SPEC = { name: 'field', expected: 'an HTML element', accepts: () => true };

export function field(target: HTMLElement | string, options?: FieldOptions): Field {
  return widget<HTMLElement, FieldOptions, Field>(SPEC, target, options, (life) => {
    const { el, id, signal, attr, on } = life;
    const control = el.querySelector<FieldControl>('[data-tk="input"],[data-tk="select"]');
    if (!control) return life.fail('needs a control with data-tk="input" or data-tk="select" inside');

    const label = el.querySelector<HTMLLabelElement>('label');
    const hint = el.querySelector<HTMLElement>('[data-part="hint"]');
    const existing = el.querySelector<HTMLElement>('[data-part="error"]');
    const error = existing ?? el.ownerDocument.createElement('p');
    const reveal = el.querySelector<HTMLButtonElement>('[data-part="reveal"]');
    let custom: string | null = null;
    let touched = false;

    if (!control.id) attr(control, 'id', `${id}-input`);
    if (label && !label.contains(control)) attr(label, 'for', control.id);
    if (hint && !hint.id) attr(hint, 'id', `${id}-hint`);
    if (!error.id) attr(error, 'id', `${id}-error`);
    if (!existing) {
      error.setAttribute('data-part', 'error');
      el.append(error);
      life.undo(() => error.remove());
    }
    attr(error, 'aria-live', 'polite');
    if (hint) life.refer(control, 'aria-describedby', hint.id);

    const show = (message: string) => {
      life.text(error, message);
      attr(control, 'aria-invalid', message ? 'true' : null);
      life[message ? 'refer' : 'unrefer'](control, 'aria-describedby', error.id);
    };
    const setCustom = (message: string | null) => {
      custom = message;
      setReason(control, 'server', message);
    };
    const read = () => {
      if (custom !== null) return custom;
      if (control.validity.valid) return '';
      return life.options.message?.(control) || control.validationMessage;
    };
    const check = () => {
      if (signal.aborted) return control.validity.valid;
      touched = true;
      const message = read();
      show(message);
      return message === '';
    };
    life.undo(() => setCustom(null));

    on(control, 'blur', () => {
      if (touched || control.value !== '') check();
    });
    on(control, 'input', () => {
      if (custom !== null) setCustom(null);
      if (touched) show(read());
    });
    on(control, 'invalid', (e) => {
      e.preventDefault();
      check();
      const first = control.form?.querySelector<HTMLElement>(':invalid:not(fieldset)');
      if (!first || first === control) control.focus();
    });
    if (control.form)
      on(control.form, 'reset', () => {
        setCustom(null);
        touched = false;
        show('');
      });
    if (reveal && control.localName === 'input') {
      attr(reveal, 'aria-pressed', 'false');
      on(reveal, 'click', () => {
        const hidden = control.type === 'password';
        attr(control, 'type', hidden ? 'text' : 'password');
        attr(reveal, 'aria-pressed', String(hidden));
      });
    }

    if (control.getAttribute('aria-invalid') === 'true' && existing) life.refer(control, 'aria-describedby', error.id);
    else show('');

    return {
      own: {
        control,
        check,
        setError(message) {
          if (signal.aborted) return;
          setCustom(message || null);
          touched = true;
          show(read());
        },
      },
      apply() {
        if (touched) show(read());
      },
    };
  });
}
