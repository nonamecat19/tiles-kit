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
  refresh(): void;
}

export const CONTROL =
  '[data-tk="input"],[data-tk="select"],[data-tk="file"],[data-tk="rating"]>input,[data-tk="range"]>input';

const SPEC = { name: 'field', expected: 'an HTML element', accepts: () => true };

export function field(target: HTMLElement | string, options?: FieldOptions): Field {
  return widget<HTMLElement, FieldOptions, Field>(SPEC, target, options, (life) => {
    const { el, id, signal, attr, on } = life;
    const control = el.querySelector<FieldControl>(CONTROL);
    if (!control)
      return life.fail('needs a control with data-tk="input", "select", "file", "rating" or "range" inside');
    const group = control.parentElement!.closest<HTMLElement>('[data-tk="rating"],[data-tk="range"]');
    const isRating = group?.dataset['tk'] === 'rating';
    const scope = group ?? control;
    const marked = isRating ? [scope] : group ? [...group.querySelectorAll('input')] : [control];

    const label = el.querySelector<HTMLLabelElement>('label');
    const existing = el.querySelector<HTMLElement>('[data-part="error"]');
    const error = existing ?? el.ownerDocument.createElement('p');
    const reveal = el.querySelector<HTMLButtonElement>('[data-part="reveal"]');
    let custom: string | null = null;
    let touched = false;
    let shown = false;
    let hintId: string | null = null;

    if (!control.id) attr(control, 'id', `${id}-input`);
    if (label && !label.contains(control) && !isRating) attr(label, 'for', control.id);
    if (group && label && !group.hasAttribute('aria-label')) {
      if (!label.id) attr(label, 'id', `${id}-label`);
      life.refer(group, 'aria-labelledby', label.id);
    }
    if (!error.id) attr(error, 'id', `${id}-error`);
    if (!existing) {
      error.setAttribute('data-part', 'error');
      el.append(error);
      life.undo(() => error.remove());
    }
    attr(error, 'aria-live', 'polite');
    const describe = () => {
      const hint = el.querySelector<HTMLElement>('[data-part="hint"]');
      if (hint && !hint.id) attr(hint, 'id', `${id}-hint`);
      const next = hint?.id ?? null;
      if (hintId !== null && hintId !== next) life.unrefer(scope, 'aria-describedby', hintId);
      hintId = next;
      if (next !== null) life.refer(scope, 'aria-describedby', next);
      if (shown) life.refer(scope, 'aria-describedby', error.id);
    };
    describe();

    const show = (message: string) => {
      shown = message !== '';
      life.text(error, message);
      for (const one of marked) attr(one, 'aria-invalid', message ? 'true' : null);
      life[message ? 'refer' : 'unrefer'](scope, 'aria-describedby', error.id);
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

    on(scope, 'focusout', (e) => {
      if (scope.contains(e.relatedTarget as Node | null)) return;
      if (touched || (!group && control.value !== '')) check();
    });
    on(scope, 'input', () => {
      if (custom !== null) setCustom(null);
      if (touched) show(read());
    });
    on(
      scope,
      'invalid',
      (e) => {
        e.preventDefault();
        check();
        const first = control.form?.querySelector<HTMLElement>(':invalid:not(fieldset)');
        if (!first || scope.contains(first)) control.focus();
      },
      { capture: true },
    );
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

    shown = marked[0]!.getAttribute('aria-invalid') === 'true' && existing !== null;
    if (shown) describe();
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
        refresh() {
          if (!signal.aborted) describe();
        },
      },
      apply() {
        if (touched) show(read());
      },
    };
  });
}
