import { Component, computed, input } from '@angular/core';
import { GLYPHS } from '@tile-kit/binding';
import type { GlyphName } from '@tile-kit/binding';

@Component({
  selector: 'svg[tkGlyph]',
  template: `<svg:path [attr.d]="path()" />`,
  host: { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
})
export class Glyph {
  readonly tkGlyph = input.required<GlyphName>();
  protected readonly path = computed(() => GLYPHS[this.tkGlyph()]);
}
