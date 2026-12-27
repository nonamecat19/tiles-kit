import { Component, contentChild, input, output, forwardRef } from '@angular/core';
import { search } from '@tiles-kit/components';
import type { Scale, Search as SearchWidget, SearchOptions } from '@tiles-kit/components';
import { useWidget } from '../binding/control';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';
import { Button } from './button';
import { BOX } from './context';
import { Glyph } from './glyph';
import { Input } from './text';

@Component({
  selector: '[tkSearch]',
  imports: [Button, Glyph, Show],
  template: `
    @if (icon() === undefined) {
      <svg tkGlyph="search"></svg>
    } @else {
      <ng-container *tkShow="icon(); let text">{{ text }}</ng-container>
    }
    <ng-content />
    <button tkButton data-part="clear" look="plain" icon [attr.aria-label]="clearLabel()">
      <svg tkGlyph="clear"></svg>
    </button>
  `,
  host: { 'data-tk': 'search', 'data-part': 'box', '[attr.data-scale]': 'scale()' },
  providers: [{ provide: BOX, useExisting: forwardRef(() => Search) }],
})
export class Search {
  readonly clearLabel = input('Clear');
  readonly icon = input<Content>();
  readonly scale = input<Scale>();
  readonly cleared = output();

  private readonly inner = contentChild.required(Input);

  constructor() {
    useWidget<HTMLElement, SearchOptions, SearchWidget>(() => ({
      create: (el, options) => search(el, options),
      options: { onClear: () => this.cleared.emit() },
      stale: ({ control }) => control !== this.inner().element,
    }));
  }
}
