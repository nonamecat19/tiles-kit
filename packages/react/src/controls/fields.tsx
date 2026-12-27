import { createContext, use, useId, useLayoutEffect } from 'react';
import type { ComponentProps, CSSProperties, ReactElement, ReactNode, Ref } from 'react';
import { createFieldBinding, describedBy, hintId } from '@tiles-kit/binding';
import type { FieldApi } from '@tiles-kit/binding';
import { slider, sliderView, textarea } from '@tiles-kit/components';
import type { FieldControl, Scale, SliderOptions, TextareaOptions, Tone } from '@tiles-kit/components';
import { useControl, useExpose, useWidget } from '../binding/control';
import { useLatest } from '../binding/ref';
import { Button } from './button';

interface FieldIds {
  id: string;
  label: string | undefined;
  hint: string | undefined;
  refresh(): void;
}

const FieldContext = createContext<FieldIds | null>(null);

export const useLabel = (): string | undefined => use(FieldContext)?.label;

export const useIds = (id: string | undefined, own: string | undefined) => {
  const around = use(FieldContext);
  const described = describedBy(own, around?.hint);
  useLayoutEffect(() => around?.refresh(), [described]);
  return { inField: around !== null, id: id ?? around?.id, 'aria-describedby': described };
};

export type { FieldApi };

export interface FieldProps extends Omit<ComponentProps<'div'>, 'id'> {
  label: ReactNode;
  id?: string | undefined;
  hint?: ReactNode;
  error?: string | null | undefined;
  message?: ((control: FieldControl) => string) | undefined;
  api?: Ref<FieldApi> | undefined;
}

export function Field({ label, id, hint, error, message, api, ref, children, ...rest }: FieldProps): ReactElement {
  const own = useId();
  const expose = useExpose(api);
  const latest = useLatest({ error, message, expose });
  const [attach, control] = useControl(ref, () => createFieldBinding(() => latest.current));
  const ids: FieldIds = {
    id: id ?? own,
    label: typeof label === 'string' ? label : undefined,
    hint: hint == null ? undefined : hintId(id ?? own),
    refresh: control.refresh,
  };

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
  'aria-describedby': describing,
  ...rest
}: InputProps): ReactElement {
  const { inField: _, ...ids } = useIds(id, describing);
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
  'aria-describedby': describing,
  ref,
  ...rest
}: TextareaProps): ReactElement {
  const { inField: _, ...ids } = useIds(id, describing);
  const counted = Boolean(count);
  const options: TextareaOptions = { max, text: typeof count === 'function' ? count : undefined };
  const [attach, widget] = useWidget(
    (el: HTMLTextAreaElement, given: TextareaOptions) => textarea(el, given),
    options,
    { ref, rebuild: String(counted) },
  );
  useLayoutEffect(() => void widget()?.refresh());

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

export function Select({ tone, scale, id, 'aria-describedby': describing, ...rest }: SelectProps): ReactElement {
  const { inField: _, ...ids } = useIds(id, describing);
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
}

export function Slider({
  value,
  defaultValue,
  min = 0,
  max = 100,
  scale,
  format,
  marks,
  id,
  'aria-describedby': describing,
  style,
  ref,
  ...rest
}: SliderProps): ReactElement {
  const own = useId();
  const { inField, ...ids } = useIds(id, describing);
  const view = sliderView({ value: value ?? defaultValue ?? min + (max - min) / 2, min, max, format });
  const list = marks ? `${ids.id ?? own}-marks` : undefined;
  const [attach, widget] = useWidget(
    (el: HTMLInputElement, options: SliderOptions) => slider(el, options),
    { format },
    { ref, rebuild: String(inField) },
  );
  useLayoutEffect(() => void widget()?.refresh());

  return (
    <>
      {inField && (
        <output data-part="value" htmlFor={ids.id}>
          {view.text}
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
        style={{ '--_v': view.share, ...style } as CSSProperties}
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
