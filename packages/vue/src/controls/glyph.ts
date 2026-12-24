import { h } from 'vue';
import type { VNode } from 'vue';
import { GLYPHS } from '@tile-kit/binding';
import type { GlyphName } from '@tile-kit/binding';

export const glyph = (name: GlyphName): VNode =>
  h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, [h('path', { d: GLYPHS[name] })]);
