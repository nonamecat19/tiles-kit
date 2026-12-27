import { defineComponent, h, mergeProps, useId } from 'vue';
import type { ButtonHTMLAttributes, HTMLAttributes, Slots, VNode } from 'vue';
import { menu } from '@tiles-kit/components';
import type { MenuOptions, Scale } from '@tiles-kit/components';
import { box, content, element, list, roots } from '../binding/nodes';
import type { AnyTag, As, Part, Props, Slot } from '../binding/part';
import { event, flag, given, needed, text, words } from '../binding/props';
import { float, floatEmits, useFloat } from './float';
import type { FloatApi, FloatSlots } from './float';

export type MenuApi = FloatApi;

const panel = { ...float, scale: text<Scale>() };
const OPTIONS: MenuOptions = { check: false };

export type MenuProps = Props<typeof panel, HTMLAttributes, typeof floatEmits>;
export type MenuSlots = FloatSlots;

export const Menu = defineComponent({
  name: 'TkMenu',
  inheritAttrs: false,
  props: panel,
  emits: floatEmits,
  setup(props, { attrs, slots, emit, expose }) {
    const { api, draw, trigger } = useFloat((el, options: MenuOptions) => menu(el, options), OPTIONS, {
      props,
      attrs,
      slots,
      send: (open) => emit('update:open', open),
    });
    expose(api);
    return () =>
      roots([
        [...trigger()],
        h('div', draw({}, { role: 'menu', 'data-tk': 'menu', 'data-scale': props.scale }), [
          h('div', { 'data-part': 'panel' }, slots['default']?.()),
        ]),
      ]);
  },
}) as unknown as Part<MenuProps, MenuSlots, MenuApi>;

const parts = { note: words, end: words, danger: flag, disabled: flag };
const item = { ...parts, as: given<As>([String, Object, Function]) };
const check = { ...parts, checked: needed<boolean>(Boolean) };
const checkEmits = { 'update:checked': event<[checked: boolean]>() };

export type MenuItemProps = Props<typeof item, ButtonHTMLAttributes & AnyTag>;
export type MenuCheckProps = Props<typeof check, ButtonHTMLAttributes, typeof checkEmits>;
export type MenuRadioProps = Props<typeof check, ButtonHTMLAttributes>;
export interface MenuItemSlots {
  default?: Slot;
  icon?: Slot;
  note?: Slot;
  end?: Slot;
}

interface Look {
  readonly as?: As | undefined;
  readonly note?: string | number | undefined;
  readonly end?: string | number | undefined;
  readonly danger?: boolean | undefined;
  readonly disabled?: boolean | undefined;
}

function draw(props: Look, attributes: Record<string, unknown>, slots: Readonly<Slots>): VNode {
  const as = props.as ?? 'button';
  return element(
    as,
    mergeProps({ role: 'menuitem', tabindex: -1, 'aria-disabled': props.disabled || undefined }, attributes, {
      type: attributes['type'] ?? (as === 'button' ? 'button' : undefined),
      'data-part': 'item',
      'data-danger': props.danger ? '' : undefined,
    }),
    [
      slots['icon']?.({}),
      h('span', { 'data-part': 'body' }, [
        slots['default']?.(),
        box('span', { 'data-part': 'note' }, content(slots, 'note', props.note)),
      ]),
      box('span', { 'data-part': 'end' }, content(slots, 'end', props.end)),
    ],
  );
}

export const MenuItem = defineComponent({
  name: 'TkMenuItem',
  inheritAttrs: false,
  props: item,
  setup: (props, { attrs, slots }) => {
    return () => draw(props, attrs, slots);
  },
}) as unknown as Part<MenuItemProps, MenuItemSlots>;

export const MenuCheck = defineComponent({
  name: 'TkMenuCheck',
  inheritAttrs: false,
  props: check,
  emits: checkEmits,
  setup(props, { attrs, slots, emit }) {
    const click = (event: MouseEvent) => {
      if (!event.defaultPrevented) emit('update:checked', !props.checked);
    };
    return () => {
      const state = { role: 'menuitemcheckbox', 'aria-checked': props.checked, onClick: click };
      return draw(props, mergeProps(attrs, state), slots);
    };
  },
}) as unknown as Part<MenuCheckProps, MenuItemSlots>;

export const MenuRadio = defineComponent({
  name: 'TkMenuRadio',
  inheritAttrs: false,
  props: check,
  setup: (props, { attrs, slots }) => {
    return () => draw(props, { ...attrs, role: 'menuitemradio', 'aria-checked': props.checked }, slots);
  },
}) as unknown as Part<MenuRadioProps, MenuItemSlots>;

const group = { label: words };

export type MenuGroupProps = Props<typeof group, HTMLAttributes>;
export interface MenuGroupSlots {
  default?: Slot;
  label?: Slot;
}

export const MenuGroup = defineComponent({
  name: 'TkMenuGroup',
  inheritAttrs: false,
  props: group,
  setup(props, { attrs, slots }) {
    const id = useId();
    return () =>
      h('div', mergeProps({ role: 'group', 'aria-labelledby': id }, attrs), [
        h('span', { 'data-part': 'label', id }, [...list(content(slots, 'label', props.label))]),
        slots['default']?.(),
      ]);
  },
}) as unknown as Part<MenuGroupProps, MenuGroupSlots>;
