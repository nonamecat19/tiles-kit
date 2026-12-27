import type { ReactElement } from 'react';
import { GLYPHS } from '@tiles-kit/binding';
import type { GlyphName } from '@tiles-kit/binding';

export const Glyph = ({ name }: { name: GlyphName }): ReactElement => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={GLYPHS[name]} />
  </svg>
);
