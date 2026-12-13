import { expectTypeOf, test } from 'vitest';
import type { Item, PlanInput } from '../src/engine';
import type { Areas, Cuts, Settings, TileSize, Wall, WallOptions } from '../src/index';
import { WALL_OPTIONS, wall } from '../src/index';

type One = { w: number; h: number };

test('sizes, cuts and areas are objects', () => {
  expectTypeOf<{ w: 3; h: 2; upTo: { 4: One } }>().toExtend<TileSize>();
  expectTypeOf<'3x2'>().not.toExtend<TileSize>();
  expectTypeOf<{ w: 3 }>().not.toExtend<TileSize>();
  expectTypeOf<[3, 2]>().not.toExtend<TileSize>();
  expectTypeOf<{ br: One; tl: undefined }>().toExtend<Cuts>();
  expectTypeOf<{ bottom: One }>().not.toExtend<Cuts>();
  expectTypeOf<{ 4: [['a', null], ['a', 'b']] }>().toExtend<Areas>();
  expectTypeOf<{ 4: ['ab', 'ab'] }>().not.toExtend<Areas>();
  expectTypeOf<Item['cut']>().toEqualTypeOf<Cuts | undefined>();
  expectTypeOf<PlanInput['areas']>().toEqualTypeOf<Areas | undefined>();
});

test('ids are checked when they are given', () => {
  type Clock = Wall<'clock'>;
  expectTypeOf(wall<'clock'>).returns.toEqualTypeOf<Clock>();
  expectTypeOf(wall).returns.toEqualTypeOf<Wall>();
  expectTypeOf<Parameters<Clock['open']>[0]>().toEqualTypeOf<'clock' | null>();
  expectTypeOf<{ clock: { size: One } }>().toExtend<NonNullable<WallOptions<'clock'>['tiles']>>();
  expectTypeOf<{ clokc: { size: One } }>().not.toExtend<NonNullable<WallOptions<'clock'>['tiles']>>();
  expectTypeOf<ReturnType<Clock['save']>['order']>().toEqualTypeOf<'clock'[]>();
});

test('events are typed on every element', () => {
  expectTypeOf<HTMLElementEventMap['tk-order']['detail']>().toEqualTypeOf<{ order: string[] }>();
  expectTypeOf<HTMLElementEventMap['tk-open']['detail']>().toEqualTypeOf<{ id: string | null }>();
});

test('options cover every setting', () => {
  expectTypeOf<Settings[keyof Settings]>().toExtend<WallOptions[keyof Settings]>();
  expectTypeOf(WALL_OPTIONS).toEqualTypeOf<readonly (keyof WallOptions)[]>();
});
