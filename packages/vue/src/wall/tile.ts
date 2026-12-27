import { defineComponent, h, inject, mergeProps, onBeforeUnmount } from 'vue';
import type { HTMLAttributes, InjectionKey } from 'vue';
import { snapshot, tileMarks, tileOptions } from '@tiles-kit/binding';
import type { TileLook, TileRegistry } from '@tiles-kit/binding';
import type { Tone } from '@tiles-kit/components';
import type { Cuts, Material, TileOptions, TileSize } from '@tiles-kit/core';
import { useDrawn } from '../binding/control';
import { useStyle } from '../binding/nodes';
import type { Part, Props, Slot } from '../binding/part';
import { call, given, needed, tell, text } from '../binding/props';
import { useServerNode } from '../binding/server';

const tile = {
  id: needed<string>(String),
  size: given<TileSize>(Object),
  sizePlain: given<TileSize>(Object),
  tone: text<Tone>(),
  cut: given<Cuts>(Object),
  slot: text<string>(),
  area: text<string>(),
  material: text<Material>(),
  label: text<string>(),
  onPress: call<[event: MouseEvent]>(),
};

export type TileProps = Props<typeof tile, HTMLAttributes>;
export interface TileSlots {
  default?: Slot;
}

export const TILES: InjectionKey<TileRegistry | null> = Symbol('tiles-kit tiles');

const ALLOW = 'data-allow-mismatch';

export const Tile = defineComponent({
  name: 'TkTile',
  inheritAttrs: false,
  props: tile,
  setup(props, { attrs, slots }) {
    const registry = inject(TILES, null);
    const styled = useStyle();
    let known = '';
    let onDressed: (() => void) | undefined;
    let leave: (() => void) | undefined;
    const look = (): TileLook => {
      const { onPress: _, ...rest } = props;
      return rest;
    };

    useServerNode((el) => {
      if (!el.parentElement?.closest('[data-wall][data-ready]')) return;
      el.setAttribute(ALLOW, 'style');
      onDressed = () => el.removeAttribute(ALLOW);
    });
    useDrawn(() => {
      onDressed?.();
      onDressed = undefined;
      const options = snapshot(tileOptions(look())) as TileOptions;
      const next = JSON.stringify([props.id, options]);
      if (next === known) return;
      known = next;
      leave?.();
      leave = registry?.add(props.id, options);
    });
    onBeforeUnmount(() => leave?.());

    return () => {
      void JSON.stringify(tileOptions(look()));
      const name = attrs['aria-label'];
      const inside = slots['default']?.();
      return h(
        'div',
        mergeProps(attrs, {
          'aria-label': props.onPress ? undefined : name,
          ...tileMarks(look()),
          ...styled(attrs['style']),
        }),
        [
          props.onPress
            ? h(
                'button',
                {
                  'data-in': '',
                  'data-bare': '',
                  type: 'button',
                  'aria-label': name,
                  onClick: (event: MouseEvent) => tell(props.onPress, event),
                },
                inside,
              )
            : h('div', { 'data-in': '' }, inside),
        ],
      );
    };
  },
}) as unknown as Part<TileProps, TileSlots>;
