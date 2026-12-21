import { createContext, use, useId, useLayoutEffect, useRef } from 'react';
import type { ComponentProps, CSSProperties, ReactElement, ReactNode, Ref } from 'react';
import { field, slider, sliderView, textarea } from '@tile-kit/components';
import type {
  Field as FieldWidget,
  FieldControl,
  FieldOptions,
  Scale,
  SliderOptions,
  TextareaOptions,
  Tone,
} from '@tile-kit/components';
import { useLatest } from '../binding/ref';
import { useWidget } from '../binding/widget';
import { Button } from './button';

interface FieldIds {
  id: string;
  label: string | undefined;
  hint: string | undefined;
  refresh(): void;
}

const FieldContext = createContext<FieldIds | null>(null);

export const useLabel = (): string | undefined => use(FieldContext)?.label;

export const useIds = (id: string | undefined, describedBy: string | undefined) => {
  const around = use(FieldContext);
  const names = [describedBy, around?.hint].flatMap((text) => text?.split(/\s+/).filter(Boolean) ?? []);
  const described = [...new Set(names)].join(' ') || undefined;
  useLayoutEffect(() => around?.refresh(), [described]);
  return { inField: around !== null, id: id ?? around?.id, 'aria-describedby': described };
};

const CONTROL =
  '[data-tk="input"],[data-tk="select"],[data-tk="file"],[data-tk="rating"]>input,[data-tk="range"]>input';
const findControl = (el: HTMLElement) => el.querySelector<FieldControl>(CONTROL);

export type FieldApi = Pick<FieldWidget, 'element' | 'control' | 'check' | 'setError'>;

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
  const node = useRef<HTMLDivElement | null>(null);
  const applied = useRef<string | null>(null);
  const [attach, widget] = useWidget<HTMLDivElement, FieldOptions, FieldWidget>(
    (el, options) => {
      node.current = el;
      applied.current = null;
      return findControl(el) && field(el, options);
    },
    { message },
    { ref, api: api as Ref<FieldWidget> | undefined, stale: (made) => made.control !== findControl(made.element) },
  );

  const ids: FieldIds = {
    id: id ?? own,
    label: typeof label === 'string' ? label : undefined,
    hint: hint == null ? undefined : `${id ?? own}-hint`,
    refresh: () => widget()?.refresh(),
  };

  useLayoutEffect(() => {
    const el = node.current!;
    const controls = [...el.querySelectorAll<HTMLElement>(`${CONTROL},[data-tk="slider"]`)];
    const known = new Set<string>();
    for (const { id: name } of controls) {
      if (name && known.has(name))
        throw new Error('tile-kit: a Field holds one control; give the second one its own id');
      known.add(name);
    }
    const target = findControl(el) ?? controls[0];
    const text = el.querySelector<HTMLLabelElement>(':scope>label');
    const named = target?.closest('[data-tk="rating"]')?.id || target?.id;
    if (text && named && text.htmlFor !== named) text.htmlFor = named;
    widget()?.refresh();
  });

  const wanted = useLatest(error || null);
  const apply = () => {
    const now = widget();
    if (!now || wanted.current === applied.current) return;
    applied.current = wanted.current;
    now.setError(wanted.current);
  };
  useLayoutEffect(apply);

  useLayoutEffect(() => {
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
}: InputProps): ReactElement {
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
}: TextareaProps): ReactElement {
  const { inField: _, ...ids } = useIds(id, describedBy);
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

export function Select({ tone, scale, id, 'aria-describedby': describedBy, ...rest }: SelectProps): ReactElement {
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
  'aria-describedby': describedBy,
  style,
  ref,
  ...rest
}: SliderProps): ReactElement {
  const own = useId();
  const { inField, ...ids } = useIds(id, describedBy);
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
