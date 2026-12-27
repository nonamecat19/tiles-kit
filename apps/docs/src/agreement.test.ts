import { CHOICES, DEFAULTS } from '@tiles-kit/core';
import type { Settings } from '@tiles-kit/core';
import { THEME_FIELDS, themeDefaults, valueToCss } from '@tiles-kit/themes';
import type { ResolvedTheme } from '@tiles-kit/themes';
import { expect, expectTypeOf, test } from 'vitest';
import { CHOICES as NATIVE_CHOICES, DEFAULTS as NATIVE_DEFAULTS } from '../../../packages/native/src/settings.ts';

const wallFields = THEME_FIELDS.filter(({ path }) => path.startsWith('wall.'));

test('the wall defaults of themes, core and native are equal', () => {
  expect(DEFAULTS).toMatchObject(themeDefaults.wall!);
  expect(NATIVE_DEFAULTS).toMatchObject(themeDefaults.wall!);
});

test('the words of the theme fields are the choices of core and native', () => {
  const words = Object.fromEntries(
    wallFields.flatMap((field) => (field.words ? [[field.path.slice('wall.'.length), [...field.words]]] : [])),
  );
  expect(Object.keys(words)).toEqual(expect.arrayContaining(['corner', 'nest', 'seat', 'travel']));
  expect(CHOICES).toMatchObject(words);
  expect(NATIVE_CHOICES).toMatchObject(words);
  expect(NATIVE_CHOICES.joint).toEqual(CHOICES.joint);
  const joint = wallFields.find(({ kind }) => kind === 'joint')!;
  expect(CHOICES.joint.map((word) => valueToCss(joint, word))).toEqual(CHOICES.joint);
  expect(() => valueToCss(joint, 'other')).toThrow();
});

test('a resolved theme gives wall settings', () => {
  expectTypeOf<ResolvedTheme['wall']>().toExtend<Partial<Settings>>();
});
