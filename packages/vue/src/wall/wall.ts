import {
  defineComponent,
  h,
  mergeProps,
  onBeforeUnmount,
  onBeforeUpdate,
  onMounted,
  onUpdated,
  provide,
  shallowRef,
} from 'vue';
import type { HTMLAttributes, PublicProps } from 'vue';
import { WALL_SETTINGS, createWallControl } from '@tiles-kit/binding';
import type { WallApi, WallSettings } from '@tiles-kit/binding';
import type { Sizes, WallError, WallInfo } from '@tiles-kit/core';
import { follow, handle, useTurn } from '../binding/control';
import { flatten, useStyle } from '../binding/nodes';
import type { PartInstance, Slot } from '../binding/part';
import { call, event, flag, given, tell, text } from '../binding/props';
import { TILES } from './tile';

export type { WallApi };

export interface WallProps<Id extends string = string>
  extends Omit<HTMLAttributes, 'onError' | keyof WallSettings>, WallSettings {
  order?: readonly Id[] | undefined;
  'onUpdate:order'?: ((order: Id[]) => void) | undefined;
  sizes?: Sizes | undefined;
  'onUpdate:sizes'?: ((sizes: Sizes) => void) | undefined;
  opened?: NoInfer<Id> | null | undefined;
  'onUpdate:opened'?: ((id: Id | null) => void) | undefined;
  editing?: boolean | undefined;
  onLayout?: ((info: WallInfo<Id>) => void) | undefined;
  onRest?: (() => void) | undefined;
  onError?: ((error: WallError) => void) | undefined;
}

export interface WallSlots<Id extends string = string> {
  default?: Slot;
  tile?: Slot<{ id: Id }>;
}

const API = ['element', 'opened', 'open', 'save', 'load', 'info', 'settled', 'refresh'] as const;
const settings = Object.fromEntries(
  WALL_SETTINGS.map((name) => [name, name === 'fill' ? flag : given()]),
) as unknown as Record<keyof WallSettings, ReturnType<typeof given<unknown>>>;

export const Wall = defineComponent({
  name: 'TkWall',
  inheritAttrs: false,
  props: {
    ...settings,
    order: given<readonly string[]>(Array),
    sizes: given<Sizes>(Object),
    opened: text<string>(),
    editing: flag,
    onError: call<[error: WallError]>(),
  },
  emits: {
    'update:order': event<[order: string[]]>(),
    'update:sizes': event<[sizes: Sizes]>(),
    'update:opened': event<[id: string | null]>(),
    layout: event<[info: WallInfo]>(),
    rest: event<[]>(),
  },
  setup(props, { attrs, slots, emit, expose }) {
    const node = shallowRef<HTMLDivElement | null>(null);
    const [turn, recheck] = useTurn();
    const styled = useStyle();
    let active: Element | null = null;

    const read = () => {
      const { order, sizes, opened, editing, onError, ...rest } = props;
      return {
        settings: rest as WallSettings,
        order,
        sizes,
        opened,
        editing,
        mutable: true,
        onOrderChange: (next: string[]) => emit('update:order', next),
        onSizesChange: (next: Sizes) => emit('update:sizes', next),
        onOpenedChange: (id: string | null) => emit('update:opened', id),
        onLayout: (info: WallInfo) => emit('layout', info),
        onRest: () => emit('rest'),
        onError: onError && ((error: WallError) => tell(props.onError, error)),
      };
    };
    const control = createWallControl(read, recheck);
    provide(TILES, control.registry);
    expose(handle<WallApi>(API, () => control.api));

    onMounted(() => {
      control.mount(node.value!);
      control.sync(turn.value);
    });
    onBeforeUpdate(() => {
      const now = (node.value?.getRootNode() as DocumentOrShadowRoot | undefined)?.activeElement ?? null;
      active = node.value?.contains(now) ? now : null;
    });
    onUpdated(() => {
      if (active?.isConnected && !active.matches(':focus')) (active as HTMLElement).focus({ preventScroll: true });
      active = null;
      control.sync(turn.value);
    });
    onBeforeUnmount(() => control.destroy());

    return () => {
      const { settings: wanted, order, sizes, opened, editing } = read();
      follow(turn.value, wanted, order, sizes, opened, editing);
      return h('div', mergeProps(attrs, { 'data-wall': '', ref: node, ...styled(attrs['style']) }), [
        ...(slots['tile'] ? (order ?? []) : []).flatMap((id) => flatten(slots['tile']!({ id }), `tile ${id}/`)),
        ...flatten(slots['default']?.({}) ?? []),
      ]);
    };
  },
}) as unknown as new <Id extends string = string>(
  props: WallProps<Id> & PublicProps,
) => PartInstance<WallProps<Id>, WallSlots<Id>, WallApi<Id>>;
