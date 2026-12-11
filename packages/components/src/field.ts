export type FieldControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export interface FieldOptions {
  message?: (control: FieldControl) => string;
}

export interface Field {
  readonly element: HTMLElement;
  readonly control: FieldControl;
  check(): boolean;
  setError(message: string | null): void;
  destroy(): void;
}

const fields = new WeakMap<HTMLElement, Field>();
let count = 0;

export function field(el: HTMLElement, options: FieldOptions = {}): Field {
  const known = fields.get(el);
  if (known) return known;
  const control = el.querySelector<FieldControl>('[data-tk="input"],[data-tk="select"]');
  if (!control) throw new Error('tiles-kit: a field needs an element with data-tk="input" or data-tk="select"');

  const uid = `tk-field-${++count}`;
  const off = new AbortController();
  const signal = off.signal;
  const label = el.querySelector<HTMLLabelElement>('label');
  const hint = el.querySelector<HTMLElement>('[data-part="hint"]');
  const existing = el.querySelector<HTMLElement>('[data-part="error"]');
  const error = existing ?? el.ownerDocument.createElement('p');
  const reveal = el.querySelector<HTMLButtonElement>('[data-part="reveal"]');
  const before = ['id', 'aria-describedby', 'aria-invalid', 'type'].map(
    (name) => [name, control.getAttribute(name)] as const,
  );
  const labelFor = label?.getAttribute('for') ?? null;
  const text = error.textContent;
  let custom: string | null = null;
  let touched = false;

  control.id ||= `${uid}-input`;
  if (label && !label.contains(control)) label.htmlFor = control.id;
  if (hint) hint.id ||= `${uid}-hint`;
  error.id ||= `${uid}-error`;
  if (!existing) {
    error.setAttribute('data-part', 'error');
    el.append(error);
  }
  error.setAttribute('aria-live', 'polite');

  const show = (message: string) => {
    if (error.textContent !== message) error.textContent = message;
    if (message) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
    const ids = [hint?.id, message ? error.id : undefined].filter(Boolean);
    if (ids.length) control.setAttribute('aria-describedby', ids.join(' '));
    else control.removeAttribute('aria-describedby');
  };
  const read = () => {
    if (custom !== null) return custom;
    if (control.validity.valid) return '';
    return options.message?.(control) || control.validationMessage;
  };

  const api: Field = {
    element: el,
    control,
    check() {
      touched = true;
      const message = read();
      show(message);
      return message === '';
    },
    setError(message) {
      custom = message;
      control.setCustomValidity(message ?? '');
      touched = true;
      show(read());
    },
    destroy() {
      if (signal.aborted) return;
      off.abort();
      if (custom !== null) control.setCustomValidity('');
      for (const [name, value] of before) {
        if (value === null) control.removeAttribute(name);
        else control.setAttribute(name, value);
      }
      if (label && labelFor === null) label.removeAttribute('for');
      if (existing) {
        error.textContent = text;
        error.removeAttribute('aria-live');
      } else error.remove();
      reveal?.removeAttribute('aria-pressed');
      fields.delete(el);
    },
  };

  control.addEventListener(
    'blur',
    () => {
      if (touched || control.value !== '') api.check();
    },
    { signal },
  );
  control.addEventListener(
    'input',
    () => {
      if (custom !== null) {
        custom = null;
        control.setCustomValidity('');
      }
      if (touched) show(read());
    },
    { signal },
  );
  control.addEventListener(
    'invalid',
    (e) => {
      e.preventDefault();
      api.check();
      const first = control.form?.querySelector<HTMLElement>(':invalid:not(fieldset)');
      if (!first || first === control) control.focus();
    },
    { signal },
  );
  control.form?.addEventListener(
    'reset',
    () => {
      custom = null;
      touched = false;
      control.setCustomValidity('');
      show('');
    },
    { signal },
  );
  if (reveal && control instanceof HTMLInputElement) {
    reveal.setAttribute('aria-pressed', 'false');
    reveal.addEventListener(
      'click',
      () => {
        const on = control.type === 'password';
        control.type = on ? 'text' : 'password';
        reveal.setAttribute('aria-pressed', String(on));
      },
      { signal },
    );
  }

  if (control.getAttribute('aria-invalid') === 'true' && existing) {
    control.setAttribute('aria-describedby', [hint?.id, error.id].filter(Boolean).join(' '));
  } else show('');
  fields.set(el, api);
  return api;
}
