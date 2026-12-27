import { Component, input, forwardRef } from '@angular/core';
import type { Scale } from '@tiles-kit/components';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';
import { Button } from './button';
import { BOX } from './context';

@Component({
  selector: '[tkInputBox]',
  imports: [Button, Show],
  template: `
    <ng-container *tkShow="before(); let text">{{ text }}</ng-container>
    <ng-content />
    <ng-container *tkShow="after(); let text">{{ text }}</ng-container>
    @if (reveal() != null) {
      <button tkButton look="plain" data-part="reveal">
        <ng-container *tkShow="reveal(); let text">{{ text }}</ng-container>
      </button>
    }
  `,
  host: { 'data-part': 'box', '[attr.data-scale]': 'scale()' },
  providers: [{ provide: BOX, useExisting: forwardRef(() => InputBox) }],
})
export class InputBox {
  readonly before = input<Content>();
  readonly after = input<Content>();
  readonly reveal = input<Content>();
  readonly scale = input<Scale>();
}
