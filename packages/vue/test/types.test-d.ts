import { expectTypeOf } from 'vitest';
import { h } from 'vue';
import type { Component } from 'vue';
import { extendTheme, masonry } from '@tiles-kit/themes';
import { Bars, Button, Dialog, Donut, Tabs, Theme, Tile, Wall } from '../src/index';
import type {
  BadgeProps,
  ButtonProps,
  DialogApi,
  DialogProps,
  FieldApi,
  ProgressProps,
  RadioProps,
  RingProps,
  Sizes,
  StatProps,
  StatusKind,
  SwitchProps,
  TabsProps,
  ThemeProps,
  TileProps,
  WallApi,
  WallProps,
} from '../src/index';

type Room = 'hall' | 'study';
type RoomTab = { id: Room; label: string; content: string };
const order: readonly Room[] = ['hall', 'study'];

expectTypeOf<{ order: readonly Room[] }>().toExtend<WallProps<Room>>();
expectTypeOf<{ order: readonly Room[]; opened: 'attic' }>().not.toExtend<WallProps<Room>>();
expectTypeOf<WallProps>().not.toHaveProperty('tiles');
expectTypeOf<WallApi>().not.toHaveProperty('destroy');
expectTypeOf<ReturnType<WallApi['open']>>().toEqualTypeOf<void>();
expectTypeOf<FieldApi>().not.toHaveProperty('destroy');
expectTypeOf<DialogApi>().not.toHaveProperty('destroy');

expectTypeOf<{
  id: string;
  size: { w: number; h: number; upTo: { 4: { w: number; h: number } } };
}>().toExtend<TileProps>();
expectTypeOf<{ id: string; size: string }>().not.toExtend<TileProps>();
expectTypeOf<{ id: string; size: { w: number } }>().not.toExtend<TileProps>();
expectTypeOf<{ id: string; material: 'glas' }>().not.toExtend<TileProps>();
expectTypeOf<{ size: { w: number; h: number } }>().not.toExtend<TileProps>();
expectTypeOf<{ theme: string }>().not.toExtend<ThemeProps>();
expectTypeOf<{ open: string }>().not.toExtend<DialogProps>();
expectTypeOf<SwitchProps>().not.toHaveProperty('indeterminate');
expectTypeOf<RadioProps>().not.toHaveProperty('indeterminate');

expectTypeOf<StatusKind>().toEqualTypeOf<'done' | 'warning' | 'error'>();
expectTypeOf<ButtonProps['kind']>().toEqualTypeOf<StatusKind | undefined>();
expectTypeOf<ProgressProps['kind']>().toEqualTypeOf<StatusKind | undefined>();
expectTypeOf<RingProps['kind']>().toEqualTypeOf<StatusKind | undefined>();
expectTypeOf<BadgeProps['kind']>().toEqualTypeOf<StatusKind | 'info' | undefined>();
expectTypeOf<StatProps['kind']>().toEqualTypeOf<StatusKind | 'info' | undefined>();

expectTypeOf<{ items: RoomTab[]; label: string; selected: 'hall' }>().toExtend<TabsProps<Room>>();
expectTypeOf<{ items: RoomTab[]; label: string; selected: 'attic' }>().not.toExtend<TabsProps<Room>>();

for (const one of [Bars, Button, Dialog, Donut, Tabs, Theme, Tile, Wall]) expectTypeOf(one).toExtend<Component>();

const rooms: RoomTab[] = [];
export const wall = new Wall({
  cols: 6,
  breaks: { 0: 2, 700: 6 },
  order,
  sizes: { hall: { w: 2, h: 2 } },
  opened: 'hall',
  'onUpdate:order': (next) => expectTypeOf(next).toEqualTypeOf<Room[]>(),
  'onUpdate:sizes': (next) => expectTypeOf(next).toEqualTypeOf<Sizes>(),
  'onUpdate:opened': (id) => expectTypeOf(id).toEqualTypeOf<Room | null>(),
});
export const tabs = new Tabs({
  items: rooms,
  label: 'Rooms',
  'onUpdate:selected': (id) => expectTypeOf(id).toEqualTypeOf<Room>(),
});
const data = [{ label: 'Mon', value: 1, date: 'x' }];
export const bars = new Bars({ label: 'Steps', data, onSelect: ({ date }) => expectTypeOf(date).toBeString() });
export const donut = new Donut({ label: 'Steps', data, onSelect: ({ date }) => expectTypeOf(date).toBeString() });
export const page = h(Theme, { theme: extendTheme(masonry, { name: 'mine', wall: { gap: 6 } }), nonce: 'n' }, () => [
  h(Tile, { id: 'hall', size: { w: 3, h: 2 }, onPress: (event) => event.type }),
  h(Button, { look: 'hot', onClick: (event: MouseEvent) => event.type }),
]);
