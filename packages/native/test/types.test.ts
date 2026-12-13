import { describe, expectTypeOf, test } from 'vitest';
import type { Areas, Cuts, PlanInput, SavedInput, Settings, TileSize, TileSpec } from '../src/index';

describe('types', () => {
  test('a size is an object with both sides', () => {
    expectTypeOf<{ w: 3; h: 2; upTo: { 4: { w: 2; h: 2 } } }>().toExtend<TileSize>();
    expectTypeOf<'3x2'>().not.toExtend<TileSize>();
    expectTypeOf<[3, 2]>().not.toExtend<TileSize>();
    expectTypeOf<{ w: 3 }>().not.toExtend<TileSize>();
    expectTypeOf<{ id: 'a'; size: '3x2' }>().not.toExtend<TileSpec>();
  });

  test('a cut is named by its corner', () => {
    expectTypeOf<keyof Cuts>().toEqualTypeOf<'tl' | 'tr' | 'br' | 'bl'>();
    expectTypeOf<{ br: '1x1' }>().not.toExtend<Cuts>();
  });

  test('area rows are arrays', () => {
    expectTypeOf<{ 4: [['a', null]] }>().toExtend<Areas>();
    expectTypeOf<{ 4: ['aab'] }>().not.toExtend<Areas>();
    expectTypeOf<PlanInput['areas']>().toEqualTypeOf<Areas | undefined>();
  });

  test('settings and saved walls refuse unknown words', () => {
    expectTypeOf<'bevl'>().not.toExtend<Settings['corner']>();
    expectTypeOf<Settings['joint']>().toEqualTypeOf<'equal' | 'gap' | number>();
    expectTypeOf<{ sizes: { a: [1, 2] } }>().not.toExtend<SavedInput>();
  });
});
