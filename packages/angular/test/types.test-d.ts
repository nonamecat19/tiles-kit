import type { InputSignalWithTransform, OutputEmitterRef } from '@angular/core';
import { expectTypeOf } from 'vitest';
import type { WallSettings } from '@tiles-kit/binding';
import type { ThemeDefinition } from '@tiles-kit/themes';
import type {
  Badge,
  Bars,
  Button,
  Content,
  DialogApi,
  FieldApi,
  ItemSelect,
  Sizes,
  StatusKind,
  Switch,
  TabItem,
  Tabs,
  Theme,
  Tile,
  Tone,
  Wall,
  WallApi,
} from '../src/index';

type Room = 'hall' | 'study';
type Given<T> = T extends InputSignalWithTransform<any, infer W> ? W : never;
type Sent<T> = T extends OutputEmitterRef<infer V> ? V : never;

expectTypeOf<keyof WallSettings>().toExtend<keyof Wall>();
expectTypeOf<Wall>().not.toHaveProperty('tiles');
expectTypeOf<Given<Wall<Room>['order']>>().toEqualTypeOf<readonly Room[] | undefined>();
expectTypeOf<Sent<Wall<Room>['orderChange']>>().toEqualTypeOf<Room[]>();
expectTypeOf<Sent<Wall<Room>['openedChange']>>().toEqualTypeOf<Room | null>();
expectTypeOf<Sent<Wall['sizesChange']>>().toEqualTypeOf<Sizes>();
expectTypeOf<'wide'>().not.toExtend<Given<Wall['gap']>>();
expectTypeOf<'12'>().toExtend<Given<Wall['gap']>>();

expectTypeOf<WallApi>().not.toHaveProperty('destroy');
expectTypeOf<FieldApi>().not.toHaveProperty('destroy');
expectTypeOf<DialogApi>().not.toHaveProperty('destroy');

expectTypeOf<Given<Tile['id']>>().toEqualTypeOf<string>();
expectTypeOf<{ w: number }>().not.toExtend<Given<Tile['size']>>();
expectTypeOf<'glas'>().not.toExtend<Given<Tile['material']>>();
expectTypeOf<Given<Theme['theme']>>().toEqualTypeOf<ThemeDefinition>();

expectTypeOf<Given<Button['kind']>>().toEqualTypeOf<StatusKind | undefined>();
expectTypeOf<Given<Button['tone']>>().toEqualTypeOf<Tone | undefined>();
expectTypeOf<Given<Badge['kind']>>().toEqualTypeOf<StatusKind | 'info' | undefined>();
expectTypeOf<Switch>().not.toHaveProperty('indeterminate');

expectTypeOf<Given<Tabs<Room>['items']>>().toEqualTypeOf<readonly TabItem<Room>[]>();
expectTypeOf<Given<Tabs<Room>['selected']>>().toEqualTypeOf<Room | undefined>();
expectTypeOf<Sent<Tabs<Room>['selectedChange']>>().toEqualTypeOf<Room>();
type Day = { label: string; value: number; date: string };
expectTypeOf<Bars<Day>['itemSelect']['emit']>().parameter(0).toEqualTypeOf<ItemSelect<Day> | undefined>();
expectTypeOf<string>().toExtend<Content>();
expectTypeOf<boolean>().not.toExtend<Content>();
