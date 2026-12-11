import { createContext, use, useId, useRef } from 'react';
import type { ComponentProps, CSSProperties, ReactNode, Ref } from 'react';
import { field, slider, textarea } from '@tiles-kit/components';
import type { Field as FieldApi, FieldControl, Slider as SliderApi } from '@tiles-kit/components';
import type { Scale, Tone } from './theme';
import { useApi, useBrowserEffect, useLatest, useNode } from './use';

export interface ButtonProps extends ComponentProps<'button'> {
  look?: 'hot' | 'soft' | 'line' | 'plain' | undefined;
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  icon?: boolean | undefined;
  busy?: boolean | undefined;
  pressed?: boolean | undefined;
}

export const Button = ({ look, tone, scale, icon, busy, pressed, type = 'button', ...rest }: ButtonProps) => (
  <button
    aria-busy={busy || undefined}
    aria-pressed={pressed}
    {...rest}
    type={type}
    data-tk="button"
    data-look={look}
    data-tone={tone}
    data-scale={scale}
    data-icon={icon ? '' : undefined}
  />
);

interface FieldIds {
  id: string;
  hint: string | undefined;
}

const FieldContext = createContext<FieldIds | null>(null);

const useIds = (id: string | undefined, describedBy: string | undefined) => {
  const around = use(FieldContext);
  return { inField: around !== null, id: id ?? around?.id, 'aria-describedby': describedBy ?? around?.hint };
};

export interface FieldProps extends Omit<ComponentProps<'div'>, 'id'> {
  label: ReactNode;
  id?: string | undefined;
  hint?: ReactNode;
  error?: string | null | undefined;
  message?: ((control: FieldControl) => string) | undefined;
  api?: Ref<FieldApi> | undefined;
}

export function Field({ label, id, hint, error, message, api: outer, ref, children, ...rest }: FieldProps) {
  const own = useId();
  const [node, attach] = useNode<HTMLDivElement>(ref);
  const api = useRef<FieldApi | null>(null);
  const applied = useRef<string | null>(null);
  const latest = useLatest(message);
  const ids: FieldIds = { id: id ?? own, hint: hint == null ? undefined : `${id ?? own}-hint` };

  useBrowserEffect(
    () => () => {
      api.current?.destroy();
      api.current = null;
      applied.current = null;
    },
    [],
  );

  useBrowserEffect(() => {
    const el = node.current!;
    const control = el.querySelector<FieldControl>('[data-tk="input"],[data-tk="select"]');
    if (api.current?.control !== (control ?? undefined)) {
      api.current?.destroy();
      api.current = control ? field(el, { message: (one) => latest.current?.(one) ?? '' }) : null;
      applied.current = null;
    }
    const target = control ?? el.querySelector('[data-tk="slider"]');
    const text = el.querySelector<HTMLLabelElement>(':scope>label');
    if (text && target?.id && text.htmlFor !== target.id) text.htmlFor = target.id;
  });

  const wanted = useLatest(error || null);
  const apply = () => {
    if (!api.current || wanted.current === applied.current) return;
    applied.current = wanted.current;
    api.current.setError(wanted.current);
  };
  useBrowserEffect(apply);

  useBrowserEffect(() => {
    const el = node.current!;
    let timer = 0;
    const again = (event: Event) => {
      if (!(event.target as Element).contains(el)) return;
      applied.current = null;
      clearTimeout(timer);
      timer = window.setTimeout(apply);
    };
    el.ownerDocument.addEventListener('submit', again, true);
    return () => {
      clearTimeout(timer);
      el.ownerDocument.removeEventListener('submit', again, true);
    };
  }, []);

  useApi(outer, () => api.current, []);

  return (
    <FieldContext value={ids}>
      <div {...rest} data-tk="field" ref={attach}>
        <label htmlFor={ids.id}>{label}</label>
        {children}
        {hint != null && (
          <p data-part="hint" id={ids.hint}>
            {hint}
          </p>
        )}
        <p data-part="error" />
      </div>
    </FieldContext>
  );
}

export interface InputProps extends ComponentProps<'input'> {
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  before?: ReactNode;
  after?: ReactNode;
  reveal?: ReactNode;
}

export function Input({
  tone,
  scale,
  before,
  after,
  reveal,
  id,
  'aria-describedby': describedBy,
  ...rest
}: InputProps) {
  const { inField: _, ...ids } = useIds(id, describedBy);
  const boxed = before != null || after != null || reveal != null;
  const input = <input {...rest} {...ids} data-tk="input" data-tone={tone} data-scale={scale} />;
  if (!boxed) return input;
  return (
    <span data-part="box" data-scale={scale}>
      {before}
      {input}
      {after}
      {reveal != null && (
        <Button look="plain" data-part="reveal">
          {reveal}
        </Button>
      )}
    </span>
  );
}

export interface TextareaProps extends ComponentProps<'textarea'> {
  tone?: Tone | undefined;
  scale?: Scale | undefined;
  max?: number | undefined;
  count?: boolean | ((used: number, max: number | null) => string) | undefined;
}

export function Textarea({
  tone,
  scale,
  max,
  count = false,
  rows,
  id,
  'aria-describedby': describedBy,
  ref,
  ...rest
}: TextareaProps) {
  const { inField: _, ...ids } = useIds(id, describedBy);
  const [node, attach] = useNode<HTMLTextAreaElement>(ref);
  const latest = useLatest(count);
  const api = useRef<ReturnType<typeof textarea> | null>(null);
  const counted = Boolean(count);
  const worded = typeof count === 'function';

  useBrowserEffect(() => {
    const text = (used: number, limit: number | null) =>
      (latest.current as (used: number, max: number | null) => string)(used, limit);
    const created = textarea(node.current!, { ...(max === undefined ? {} : { max }), ...(worded ? { text } : {}) });
    api.current = created;
    return () => {
      created.destroy();
      api.current = null;
    };
  }, [max, rest.maxLength, counted, worded]);

  useBrowserEffect(() => api.current?.update());

  return (
    <>
      <textarea
        {...rest}
        {...ids}
        data-tk="input"
        data-tone={tone}
        data-scale={scale}
        data-rows={rows}
        rows={rows}
        ref={attach}
      />
      {counted && <p data-part="count" />}
    </>
  );
}

export interface SelectProps extends ComponentProps<'select'> {
  tone?: Tone | undefined;
  scale?: Scale | undefined;
}

export function Select({ tone, scale, id, 'aria-describedby': describedBy, ...rest }: SelectProps) {
  const { inField: _, ...ids } = useIds(id, describedBy);
  return <select {...rest} {...ids} data-tk="select" data-tone={tone} data-scale={scale} />;
}

export interface SliderProps extends Omit<
  ComponentProps<'input'>,
  'type' | 'list' | 'value' | 'defaultValue' | 'min' | 'max'
> {
  value?: number | undefined;
  defaultValue?: number | undefined;
  min?: number | undefined;
  max?: number | undefined;
  scale?: Scale | undefined;
  format?: ((value: number) => string) | undefined;
  marks?: readonly { value: number; label?: string | undefined }[] | undefined;
  api?: Ref<SliderApi> | undefined;
}

export function Slider({
  value,
  defaultValue,
  min = 0,
  max = 100,
  scale,
  format,
  marks,
  api: outer,
  id,
  'aria-describedby': describedBy,
  style,
  ref,
  ...rest
}: SliderProps) {
  const own = useId();
  const { inField, ...ids } = useIds(id, describedBy);
  const [node, attach] = useNode<HTMLInputElement>(ref);
  const latest = useLatest(format);
  const api = useRef<SliderApi | null>(null);
  const formatted = format !== undefined;
  const first = value ?? defaultValue ?? min + (max - min) / 2;
  const share = max > min ? Math.min(1, Math.max(0, (first - min) / (max - min))) : 0;
  const list = marks ? `${ids.id ?? own}-marks` : undefined;

  useBrowserEffect(() => {
    const created = slider(node.current!, formatted ? { format: (now) => latest.current?.(now) ?? String(now) } : {});
    api.current = created;
    return () => {
      created.destroy();
      api.current = null;
    };
  }, [formatted, inField]);

  useBrowserEffect(() => api.current?.update());
  useApi(outer, () => api.current, [formatted, inField]);

  return (
    <>
      {inField && (
        <output data-part="value" htmlFor={ids.id}>
          {format ? format(first) : String(first)}
        </output>
      )}
      <input
        {...rest}
        {...ids}
        type="range"
        min={min}
        max={max}
        {...(value === undefined ? { defaultValue } : { value })}
        list={list}
        data-tk="slider"
        data-scale={scale}
        style={{ '--_v': +share.toFixed(5), ...style } as CSSProperties}
        ref={attach}
      />
      {marks && (
        <datalist id={list}>
          {marks.map((mark) => (
            <option key={mark.value} value={mark.value}>
              {mark.label}
            </option>
          ))}
        </datalist>
      )}
    </>
  );
}

export interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type'> {
  scale?: Scale | undefined;
  hint?: ReactNode;
  indeterminate?: boolean | undefined;
}

const InvalidContext = createContext(false);
const useInvalid = (own: CheckboxProps['aria-invalid']) => own ?? (use(InvalidContext) || undefined);

const row = (
  input: ReactNode,
  { children, hint, scale }: Pick<CheckboxProps, 'children' | 'hint' | 'scale'>,
  last = false,
) =>
  children == null ? (
    input
  ) : (
    <label data-tk="choice" data-scale={scale}>
      {!last && input}
      <span>{children}</span>
      {hint != null && <span data-part="hint">{hint}</span>}
      {last && input}
    </label>
  );

export function Checkbox({ scale, hint, indeterminate = false, children, ref, ...rest }: CheckboxProps) {
  const [node, attach] = useNode<HTMLInputElement>(ref);
  useBrowserEffect(() => {
    node.current!.indeterminate = indeterminate;
  }, [indeterminate, rest.checked]);
  const invalid = useInvalid(rest['aria-invalid']);
  return row(
    <input {...rest} aria-invalid={invalid} type="checkbox" data-tk="checkbox" data-scale={scale} ref={attach} />,
    { children, hint, scale },
  );
}

export function Radio({ scale, hint, children, indeterminate: _, ...rest }: CheckboxProps) {
  const invalid = useInvalid(rest['aria-invalid']);
  return row(<input {...rest} aria-invalid={invalid} type="radio" data-tk="radio" data-scale={scale} />, {
    children,
    hint,
    scale,
  });
}

export const Switch = ({ scale, hint, children, indeterminate: _, ...rest }: CheckboxProps) =>
  row(
    <input {...rest} type="checkbox" role="switch" data-tk="switch" data-scale={scale} />,
    { children, hint, scale },
    true,
  );

export interface ChoicesProps extends ComponentProps<'fieldset'> {
  legend: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  message?: ReactNode;
}

export function Choices({ legend, hint, error, message, children, ...rest }: ChoicesProps) {
  const id = useId();
  const described = [hint != null && `${id}-hint`, (error ?? message) != null && `${id}-error`]
    .filter(Boolean)
    .join(' ');
  return (
    <fieldset aria-describedby={described || undefined} {...rest} data-tk="choices">
      <legend>{legend}</legend>
      {hint != null && (
        <p data-part="hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      <InvalidContext value={error != null}>{children}</InvalidContext>
      {(error ?? message) != null && (
        <p data-part="error" id={`${id}-error`}>
          {error ?? message}
        </p>
      )}
    </fieldset>
  );
}
