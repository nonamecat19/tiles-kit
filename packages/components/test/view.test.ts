import { expect, expectTypeOf, test } from 'vitest';
import { bars, mount, progressView, sliderView, tabs } from '../src/index';
import type { Bars, Field, TabsChange } from '../src/index';

test('sliderView gives the share and the text of slider()', () => {
  expect(sliderView({ value: 70, min: 20, max: 120, format: (v) => `${v} %` })).toEqual({ share: 0.5, text: '70 %' });
  expect(sliderView({ value: 1, max: 3 })).toEqual({ share: 0.33333, text: '1' });
  expect(sliderView({ value: 500 })).toEqual({ share: 1, text: '500' });
  expect(sliderView({ value: 5, min: 5, max: 5 })).toEqual({ share: 0, text: '5' });
});

test('progressView gives the values and the text of progress()', () => {
  expect(progressView({ value: 64, locale: 'en' })).toEqual({ value: 64, max: 100, share: 0.64, text: '64%' });
  expect(progressView({ value: null, waiting: 'Waiting' })).toEqual({
    value: null,
    max: 100,
    share: null,
    text: 'Waiting',
  });
  expect(progressView({})).toEqual({ value: null, max: 100, share: null, text: '' });
  expect(progressView({ value: 300, max: 4, format: (v, max) => `${v} of ${max}` })).toEqual({
    value: 4,
    max: 4,
    share: 1,
    text: '4 of 4',
  });
  expect(progressView({ value: 5, max: 10, format: { minimumFractionDigits: 1 }, locale: 'de' }).text).toBe('5,0');
});

test('types follow the design', () => {
  expectTypeOf<HTMLElementEventMap['tk-change']['detail']>().toEqualTypeOf<TabsChange>();
  expectTypeOf(bars<{ label: string; value: number; date: string }>).returns.toEqualTypeOf<
    Bars<{ label: string; value: number; date: string }>
  >();
  expectTypeOf<ReturnType<Field['set']>>().toEqualTypeOf<Field>();
  expectTypeOf(tabs).parameter(0).toEqualTypeOf<HTMLElement | string>();
  expectTypeOf(mount).parameters.toExtend<unknown[]>();
});
