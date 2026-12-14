import { h, round, uid } from './dom.ts';
import type { Child } from './dom.ts';

export interface Field<T> {
  element: HTMLElement;
  get(): T;
  set(value: T): void;
}

export interface SliderOptions {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onInput?: (value: number) => void;
}

export function slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onInput,
}: SliderOptions): Field<number> & { limit(min: number, max: number): void } {
  const id = uid('slider');
  const input = h('input', { type: 'range', id, min, max, step });
  const output = h('output', { for: id });
  const paint = () => {
    output.textContent = `${round(input.valueAsNumber, 3)}${unit && ` ${unit}`}`;
    input.setAttribute('aria-valuetext', output.textContent);
  };
  input.value = String(value);
  paint();
  input.addEventListener('input', () => {
    paint();
    onInput?.(input.valueAsNumber);
  });
  return {
    element: h('div', { class: 'lab-field' }, h('label', { for: id }, label), output, input),
    get: () => input.valueAsNumber,
    set(next) {
      input.value = String(next);
      paint();
    },
    limit(low, high) {
      input.min = String(low);
      input.max = String(high);
      paint();
    },
  };
}

export type Option<T extends string> = T | { value: T; label: string };

export interface SegmentOptions<T extends string> {
  label: string;
  value: T;
  options: readonly Option<T>[];
  look?: 'doc' | 'lab';
  onChange?: (value: T) => void;
}

export function segment<T extends string>({
  label,
  value,
  options,
  look = 'lab',
  onChange,
}: SegmentOptions<T>): Field<T> {
  const name = uid('segment');
  const inputs = options.map((option) => {
    const item = typeof option === 'string' ? { value: option, label: option } : option;
    const input = h('input', { type: 'radio', name, value: item.value });
    input.checked = item.value === value;
    input.addEventListener('change', () => onChange?.(item.value));
    return { input, label: item.label, value: item.value };
  });
  const labels = inputs.map((item) => h('label', {}, item.input, h('span', {}, item.label)));
  const legend = h('legend', {}, label);
  return {
    element:
      look === 'doc'
        ? h('fieldset', { class: 'doc-choice' }, legend, ...labels)
        : h('fieldset', { class: 'lab-field lab-segment' }, legend, h('div', {}, ...labels)),
    get: () => inputs.find((item) => item.input.checked)?.value ?? value,
    set(next) {
      for (const item of inputs) item.input.checked = item.value === next;
    },
  };
}

export const choice = <T extends string>(
  label: string,
  options: readonly (readonly [T, string])[],
  value: T,
  onChange: (value: T) => void,
): Field<T> =>
  segment({
    label,
    value,
    onChange,
    look: 'doc',
    options: options.map(([id, text]) => ({ value: id, label: text })),
  });

export function toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange?: (value: boolean) => void;
}): Field<boolean> {
  const input = h('input', { type: 'checkbox', role: 'switch' });
  input.checked = value;
  input.addEventListener('change', () => onChange?.(input.checked));
  return {
    element: h('label', { class: 'lab-toggle' }, input, h('span', {}, label)),
    get: () => input.checked,
    set: (next) => void (input.checked = next),
  };
}

export interface TextOptions {
  label: string;
  value: string;
  placeholder?: string;
  hideLabel?: boolean;
  onInput?: (value: string) => void;
}

export function textField({ label, value, placeholder, hideLabel, onInput }: TextOptions): Field<string> {
  const id = uid('text');
  const input = h('input', {
    type: 'text',
    id,
    placeholder,
    spellcheck: 'false',
    autocomplete: 'off',
    'aria-label': hideLabel ? label : null,
  });
  input.value = value;
  input.addEventListener('input', () => onInput?.(input.value));
  return {
    element: hideLabel ? input : h('div', { class: 'lab-field' }, h('label', { for: id }, label), input),
    get: () => input.value,
    set: (next) => void (input.value = next),
  };
}

export function button(label: string, onClick: () => void, quiet = false): HTMLButtonElement {
  return h('button', { type: 'button', class: quiet ? 'lab-button lab-quiet' : 'lab-button', click: onClick }, label);
}

export const group = (title: string, ...children: Child[]): HTMLElement =>
  h('section', { class: 'lab-group' }, h('p', { class: 'lab-title' }, title), ...children);
