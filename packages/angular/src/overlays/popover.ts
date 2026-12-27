import { Component, computed, input } from '@angular/core';
import { popover } from '@tiles-kit/components';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';
import { FloatPart } from './float';

@Component({
  selector: '[tkPopover]',
  exportAs: 'tkPopover',
  imports: [Show],
  template: `
    <div data-part="panel">
      @if (title() != null) {
        <h2 data-part="title" [attr.id]="name() + '-title'">
          <ng-container *tkShow="title(); let text">{{ text }}</ng-container>
        </h2>
      }
      <ng-content />
    </div>
  `,
  host: {
    role: 'group',
    'data-tk': 'popover',
    '[attr.title]': 'null',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.aria-labelledby]': 'labelled()',
  },
})
export class Popover extends FloatPart {
  readonly title = input<Content>();
  readonly ariaLabel = input<string>(undefined, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string>(undefined, { alias: 'aria-labelledby' });
  protected readonly labelled = computed(
    () => this.ariaLabelledby() ?? (this.title() != null && !this.ariaLabel() ? `${this.name()}-title` : null),
  );

  constructor() {
    super((el, options) => popover(el, options), {});
  }
}
