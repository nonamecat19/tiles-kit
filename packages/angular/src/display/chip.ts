import { Component, EventEmitter, HOST_TAG_NAME, Output, inject, input } from '@angular/core';
import type { Scale, Tone } from '@tiles-kit/components';
import { flag, given } from '../binding/attributes';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';
import { Glyph } from '../controls/glyph';

@Component({
  selector: 'span[tkChip], button[tkChip]',
  imports: [Glyph, Show],
  template: `
    <ng-container *tkShow="icon(); let text">{{ text }}</ng-container>
    <span data-part="label"><ng-content /></span>
    @if (removed.observed) {
      <button
        type="button"
        data-part="remove"
        [attr.aria-label]="removeLabel()"
        [attr.disabled]="disabled() ? '' : null"
        (click)="removed.emit($event)"
      >
        <svg tkGlyph="remove"></svg>
      </button>
    }
  `,
  host: {
    'data-tk': 'chip',
    '[attr.type]': `isButton ? 'button' : null`,
    '[attr.disabled]': `isButton && disabled() ? '' : null`,
    '[attr.aria-pressed]': 'pressed() ?? givenPressed',
    '[attr.data-tone]': 'tone()',
    '[attr.data-scale]': 'scale()',
  },
})
export class Chip {
  readonly icon = input<Content>();
  readonly tone = input<Tone>();
  readonly scale = input<Scale>();
  readonly pressed = input<boolean>();
  readonly removeLabel = input<string>();
  readonly disabled = input(undefined, { transform: flag });
  @Output() readonly removed = new EventEmitter<MouseEvent>();

  protected readonly isButton = inject(HOST_TAG_NAME) === 'button';
  protected readonly givenPressed = given('aria-pressed');
}
