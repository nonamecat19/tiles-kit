import { extendTheme, masonry, presets, resolveTheme } from '../src/index';
import type { ResolvedColor, StatusKind, ThemeDefinition, ThemeName, ThemeOverrides } from '../src/index';

const clay: ThemeDefinition = {
  name: 'clay',
  page: { ground: '#e9e4dc', ink: '#221d18', pick: '#221d18' },
  common: { hot: '#2f6b4f', onHot: '#fff' },
  tile: { body: 'var(--tk-paper)', ink: '#221d18', shadow: [{ dy: 2, blur: 4, color: 'rgba(0,0,0,.2)' }] },
  tones: { a: { vars: { '--tk-paper': '#faf8f4' } } },
};
// @ts-expect-error
export const noPick: ThemeDefinition = { ...clay, page: { ground: '#fff', ink: '#000' } };
// @ts-expect-error
export const typo: ThemeDefinition = { ...clay, wall: { gpa: 4 } };
// @ts-expect-error
export const word: ThemeDefinition = { ...clay, wall: { corner: 'bevl' } };
// @ts-expect-error
export const text: ThemeDefinition = { ...clay, wall: { gap: '4px' } };
// @ts-expect-error
export const outside: ThemeDefinition = { ...clay, tile: { '--tk-paper': '#fff' } };
// @ts-expect-error
export const foreign: ThemeDefinition = { ...clay, tile: { vars: { '--paper': '#fff' } } };
// @ts-expect-error
export const info: ThemeDefinition = { ...clay, tile: { status: { info: '#00f' } } };
// @ts-expect-error
export const unnamed: ThemeOverrides = { wall: { gap: 6 } };
// @ts-expect-error
export const stranger: ThemeName = 'clay';

export const name: ThemeName = 'masonry';
export const list: readonly ThemeDefinition[] = Object.values(presets);
export const mine = extendTheme(masonry, { name: 'mine', wall: { gap: 6 }, tones: { a: { body: '#123' } } });
export const urgent = extendTheme(masonry, {
  name: 'urgent',
  tones: { b: { status: { error: '#a00', onError: '#fff' } } },
});
export const kinds: Record<StatusKind, ResolvedColor> = { done: '#0f0', warning: '#ff0', error: '#f00' };
export const failed: ResolvedColor = resolveTheme(clay).tones.a.tile.status.error.fill;
const fill = resolveTheme(clay).tones.a.tile.body[0]!.paint;
export const first = fill.type === 'solid' ? fill.color : fill.stops[0]!.color;
