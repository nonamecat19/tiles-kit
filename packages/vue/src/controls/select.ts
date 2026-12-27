import { cloneVNode, defineComponent, h, mergeProps, shallowRef } from 'vue';
import type { SelectHTMLAttributes, VNode } from 'vue';
import { same } from '@tiles-kit/binding';
import type { Scale, Tone } from '@tiles-kit/components';
import { elementOf, follow, useDrawn, useTurn } from '../binding/control';
import { flatten } from '../binding/nodes';
import type { Control, Part, Props, Slot } from '../binding/part';
import { event, given, text } from '../binding/props';
import { useField } from './around';

const select = {
  modelValue: given<any>(),
  defaultValue: given<any>(),
  tone: text<Tone>(),
  scale: text<Scale>(),
};
const emits = { 'update:modelValue': event<[value: any]>() };

export type SelectProps = Props<typeof select, SelectHTMLAttributes, typeof emits>;
export interface SelectSlots {
  default?: Slot;
}

const agrees = (a: unknown, b: unknown): boolean =>
  same(a, b) || (typeof a !== 'object' && typeof b !== 'object' && String(a) === String(b));
const isChosen = (value: unknown, wanted: unknown): boolean =>
  Array.isArray(wanted) ? wanted.some((one) => agrees(one, value)) : agrees(wanted, value);

const valueOf = (option: HTMLOptionElement): unknown =>
  '_value' in option ? (option as { _value: unknown })._value : option.value;

const textOf = (node: VNode): string =>
  typeof node.children === 'string'
    ? node.children.trim()
    : Array.isArray(node.children)
      ? flatten(node.children).map(textOf).join('').trim()
      : '';

function choose(nodes: readonly unknown[], wanted: unknown): VNode[] {
  return flatten(nodes).map((node) => {
    if (node.type === 'optgroup' && Array.isArray(node.children))
      return h('optgroup', { ...node.props, key: node.key! }, choose(node.children, wanted));
    if (node.type !== 'option') return node;
    return isChosen(node.props?.['value'] ?? textOf(node), wanted) ? cloneVNode(node, { '^selected': '' }) : node;
  });
}

export const Select = defineComponent({
  name: 'TkSelect',
  inheritAttrs: false,
  props: select,
  emits,
  setup(props, { attrs, slots, emit, expose }) {
    const node = shallowRef<HTMLSelectElement | null>(null);
    const [turn, recheck] = useTurn();
    const { ids } = useField(attrs);
    const first = props.modelValue ?? props.defaultValue;
    const change = () => {
      const chosen = [...(node.value?.selectedOptions ?? [])].map(valueOf);
      emit('update:modelValue', node.value?.multiple ? chosen : chosen[0]);
      recheck();
    };
    expose(elementOf(node));
    useDrawn(() => {
      const { modelValue: wanted } = props;
      if (wanted === undefined || !node.value) return;
      const { options, multiple } = node.value;
      const all = [...options];
      if (!multiple) {
        const at = all.findIndex((option) => isChosen(valueOf(option), wanted));
        if (node.value.selectedIndex !== at) node.value.selectedIndex = at;
        return;
      }
      for (const option of all) {
        const isOn = isChosen(valueOf(option), wanted);
        if (option.selected !== isOn) option.selected = isOn;
      }
    });

    return () => {
      follow(turn.value, props.modelValue);
      const nodes = slots['default']?.() ?? [];
      return h(
        'select',
        mergeProps({ onChange: change }, attrs, {
          ...ids(),
          'data-tk': 'select',
          'data-tone': props.tone,
          'data-scale': props.scale,
          ref: node,
        }),
        first === undefined ? nodes : choose(nodes, first),
      );
    };
  },
}) as unknown as Part<SelectProps, SelectSlots, Control<HTMLSelectElement>>;
