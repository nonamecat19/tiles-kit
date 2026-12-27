import { defineComponent, h, inject, mergeProps, nextTick, shallowRef } from 'vue';
import type { InjectionKey, InputHTMLAttributes, Ref, VNode } from 'vue';
import { same } from '@tiles-kit/binding';
import type { Scale } from '@tiles-kit/components';
import { elementOf, follow, useDrawn, useTurn } from '../binding/control';
import { box, content, list } from '../binding/nodes';
import type { Content } from '../binding/nodes';
import type { Control, Part, Props, Slot } from '../binding/part';
import { event, flag, given, text, words } from '../binding/props';

export const INVALID: InjectionKey<Readonly<Ref<boolean>> | null> = Symbol('tiles-kit invalid');

const base = { defaultChecked: flag, scale: text<Scale>(), hint: words };
const toggle = { ...base, modelValue: given<boolean | readonly unknown[]>([Boolean, Array]) };
const checkbox = { ...toggle, indeterminate: flag };
const radio = { ...base, modelValue: given<any>() };
const emits = { 'update:modelValue': event<[value: any]>() };

type Native = Omit<InputHTMLAttributes, 'type' | 'value' | 'indeterminate'> & { value?: any };
export type CheckboxProps = Props<typeof checkbox, Native, typeof emits>;
export type SwitchProps = Props<typeof toggle, Native, typeof emits>;
export type RadioProps = Props<typeof radio, Native, typeof emits>;
export interface ToggleSlots {
  default?: Slot;
  hint?: Slot;
}
export type ToggleApi = Control<HTMLInputElement>;

const restorers = new WeakMap<Element, () => void>();

function restoreAround(el: HTMLInputElement): void {
  const isGroup = el.type === 'radio' && el.name !== '';
  const root = el.getRootNode() as ParentNode;
  const all = isGroup ? root.querySelectorAll<HTMLInputElement>('input[type="radio"]') : [el];
  for (const one of all) if (one === el || (one.name === el.name && one.form === el.form)) restorers.get(one)?.();
}

interface ToggleProps {
  modelValue?: unknown;
  defaultChecked?: boolean | undefined;
  scale?: Scale | undefined;
  indeterminate?: boolean | undefined;
}

function useToggle(
  kind: 'checkbox' | 'radio' | 'switch',
  props: ToggleProps,
  attrs: Record<string, unknown>,
  send: (value: unknown) => void,
): { node: Ref<HTMLInputElement | null>; draw: () => VNode } {
  const node = shallowRef<HTMLInputElement | null>(null);
  const around = inject(INVALID, null);
  const [turn, recheck] = useTurn();
  const first = props.defaultChecked ? '' : undefined;

  const wanted = (): boolean | undefined => {
    const { modelValue: model } = props;
    if (model === undefined) return undefined;
    if (kind === 'radio') return same(model, attrs['value']);
    return Array.isArray(model) ? model.some((one) => same(one, attrs['value'])) : Boolean(model);
  };
  const answer = (isOn: boolean): unknown => {
    const { modelValue: model } = props;
    if (kind === 'radio') return attrs['value'];
    if (!Array.isArray(model)) return isOn;
    const rest = model.filter((one) => !same(one, attrs['value']));
    return isOn ? [...rest, attrs['value']] : rest;
  };
  const restore = () => {
    const isOn = wanted();
    if (node.value && isOn !== undefined && node.value.checked !== isOn) node.value.checked = isOn;
  };
  const change = () => {
    const el = node.value!;
    send(answer(el.checked));
    recheck();
    void nextTick(() => restoreAround(el));
  };

  let known = '';
  useDrawn(() => {
    restorers.set(node.value!, restore);
    restore();
    const { indeterminate = false } = props;
    const next = `${indeterminate} ${wanted()}`;
    if (kind !== 'checkbox' || next === known) return;
    known = next;
    node.value!.indeterminate = indeterminate;
  });

  return {
    node,
    draw() {
      follow(turn.value, props.modelValue);
      const isOn = wanted();
      return h(
        'input',
        mergeProps({ onChange: change }, attrs, {
          ...(kind === 'switch'
            ? { role: 'switch' }
            : { 'aria-invalid': attrs['aria-invalid'] ?? (around?.value || undefined) }),
          type: kind === 'radio' ? 'radio' : 'checkbox',
          ...(isOn === undefined ? { '^checked': first } : { checked: isOn }),
          'data-tk': kind,
          'data-scale': props.scale,
          ref: node,
        }),
      );
    },
  };
}

function row(text: Content, hint: Content, scale: Scale | undefined, input: VNode, isLast = false): VNode {
  if (text === undefined) return input;
  return h('label', { 'data-tk': 'choice', 'data-scale': scale }, [
    isLast ? null : input,
    h('span', [...list(text)]),
    box('span', { 'data-part': 'hint' }, hint),
    isLast ? input : null,
  ]);
}

export const Checkbox = defineComponent({
  name: 'TkCheckbox',
  inheritAttrs: false,
  props: checkbox,
  emits,
  setup(props, { attrs, slots, emit, expose }) {
    const { node, draw } = useToggle('checkbox', props, attrs, (value) => emit('update:modelValue', value));
    expose(elementOf(node));
    return () => row(content(slots, 'default'), content(slots, 'hint', props.hint), props.scale, draw());
  },
}) as unknown as Part<CheckboxProps, ToggleSlots, ToggleApi>;

export const Radio = defineComponent({
  name: 'TkRadio',
  inheritAttrs: false,
  props: radio,
  emits,
  setup(props, { attrs, slots, emit, expose }) {
    const { node, draw } = useToggle('radio', props, attrs, (value) => emit('update:modelValue', value));
    expose(elementOf(node));
    return () => row(content(slots, 'default'), content(slots, 'hint', props.hint), props.scale, draw());
  },
}) as unknown as Part<RadioProps, ToggleSlots, ToggleApi>;

export const Switch = defineComponent({
  name: 'TkSwitch',
  inheritAttrs: false,
  props: toggle,
  emits,
  setup(props, { attrs, slots, emit, expose }) {
    const { node, draw } = useToggle('switch', props, attrs, (value) => emit('update:modelValue', value));
    expose(elementOf(node));
    return () => row(content(slots, 'default'), content(slots, 'hint', props.hint), props.scale, draw(), true);
  },
}) as unknown as Part<SwitchProps, ToggleSlots, ToggleApi>;
