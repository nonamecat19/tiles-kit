import { expectTypeOf } from 'vitest';
import type { Snippet } from 'svelte';
import type {
  BadgeProps,
  BarsProps,
  ButtonProps,
  CardLinkProps,
  CheckboxProps,
  ChipPlainProps,
  ChipRemoveProps,
  DialogApi,
  DividerProps,
  FieldApi,
  ListRowButtonProps,
  ListRowLinkProps,
  MenuItemProps,
  NoticeProps,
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
  TooltipProps,
  WallApi,
  WallProps,
} from '../src/index';

type Room = 'hall' | 'study';

expectTypeOf<{ order: readonly Room[]; children: Snippet<[Room]> }>().toExtend<WallProps<Room>>();
expectTypeOf<{ children: Snippet<[Room]> }>().not.toExtend<WallProps<Room>>();
expectTypeOf<{ order: readonly Room[] }>().not.toExtend<WallProps<Room>>();
expectTypeOf<{ children: Snippet }>().toExtend<WallProps<Room>>();
expectTypeOf<WallProps>().not.toHaveProperty('tiles');
expectTypeOf<NonNullable<WallProps<Room>['onSizesChange']>>().parameter(0).toEqualTypeOf<Sizes>();
expectTypeOf<NonNullable<WallProps<Room>['onOrderChange']>>().parameter(0).toEqualTypeOf<Room[]>();
expectTypeOf<NonNullable<WallProps<Room>['onOpenedChange']>>().parameter(0).toEqualTypeOf<Room | null>();
expectTypeOf<WallApi>().not.toHaveProperty('destroy');
expectTypeOf<ReturnType<WallApi<Room>['opened']>>().toEqualTypeOf<Room | null>();
expectTypeOf<FieldApi>().not.toHaveProperty('destroy');
expectTypeOf<DialogApi>().not.toHaveProperty('destroy');

expectTypeOf<{
  id: string;
  size: { w: number; h: number; upTo: { 4: { w: number; h: number } } };
}>().toExtend<TileProps>();
expectTypeOf<{ id: string; size: string }>().not.toExtend<TileProps>();
expectTypeOf<{ id: string; size: { w: number } }>().not.toExtend<TileProps>();
expectTypeOf<{ id: string; material: 'glas' }>().not.toExtend<TileProps>();
expectTypeOf<{ theme: string }>().not.toExtend<ThemeProps>();

expectTypeOf<SwitchProps>().not.toHaveProperty('indeterminate');
expectTypeOf<RadioProps>().not.toHaveProperty('indeterminate');
expectTypeOf<{ indeterminate: boolean }>().toExtend<CheckboxProps>();
expectTypeOf<{ hint: string }>().not.toExtend<SwitchProps>();
expectTypeOf<{ hint: string; children: Snippet }>().toExtend<SwitchProps>();

expectTypeOf<{ children: Snippet; href: string; disabled: boolean }>().not.toExtend<ListRowLinkProps>();
expectTypeOf<{ children: Snippet; onclick: () => void; disabled: boolean }>().toExtend<ListRowButtonProps>();
expectTypeOf<{ children: Snippet; href: string }>().toExtend<MenuItemProps>();
expectTypeOf<{ children: Snippet }>().not.toExtend<TooltipProps>();

type RoomTab = { id: Room; label: string; content: string };
expectTypeOf<{ items: RoomTab[]; label: string; selected: 'hall' }>().toExtend<TabsProps<Room>>();
expectTypeOf<{ items: RoomTab[]; label: string; selected: 'attic' }>().not.toExtend<TabsProps<Room>>();
type Day = { label: string; value: number; date: string };
expectTypeOf<Parameters<NonNullable<BarsProps<Day>['onSelect']>>[0]>().toEqualTypeOf<Day>();

expectTypeOf<{ children: Snippet; onclick: () => void }>().not.toExtend<ChipPlainProps>();
expectTypeOf<{ children: Snippet; onRemove: () => void }>().not.toExtend<ChipRemoveProps>();
expectTypeOf<{ href: string; actions: string }>().not.toExtend<CardLinkProps>();
expectTypeOf<{ label: string; vertical: true }>().not.toExtend<DividerProps>();
expectTypeOf<{ kind: 'success' }>().not.toExtend<BadgeProps>();
expectTypeOf<{ kind: 'done'; children: Snippet }>().toExtend<NoticeProps>();

expectTypeOf<StatusKind>().toEqualTypeOf<'done' | 'warning' | 'error'>();
expectTypeOf<ButtonProps['kind']>().toEqualTypeOf<StatusKind | undefined>();
expectTypeOf<ProgressProps['kind']>().toEqualTypeOf<StatusKind | undefined>();
expectTypeOf<RingProps['kind']>().toEqualTypeOf<StatusKind | undefined>();
expectTypeOf<BadgeProps['kind']>().toEqualTypeOf<StatusKind | 'info' | undefined>();
expectTypeOf<StatProps['kind']>().toEqualTypeOf<StatusKind | 'info' | undefined>();
