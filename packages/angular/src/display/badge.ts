import { Component, Directive, computed, input } from '@angular/core';
import type { NotificationKind, Scale, Tone } from '@tiles-kit/components';
import { flag, given } from '../binding/attributes';

@Component({
  selector: '[tkBadge]',
  template: `
    @if (dot() ?? kind() !== undefined) {
      <span data-part="mark" aria-hidden="true"></span>
    }
    <ng-content />
  `,
  host: {
    'data-tk': 'badge',
    '[attr.data-kind]': 'kind()',
    '[attr.data-look]': 'look()',
    '[attr.data-tone]': 'paint()',
    '[attr.data-scale]': 'scale()',
  },
})
export class Badge {
  readonly kind = input<NotificationKind>();
  readonly dot = input(undefined, { transform: flag });
  readonly look = input<'hot' | 'soft' | 'line' | 'plain'>();
  readonly tone = input<Tone>();
  readonly scale = input<Scale>();
  protected readonly paint = computed(() => ((this.kind() ?? 'info') === 'info' ? this.tone() : undefined));
}

@Directive({
  selector: '[tkDot]',
  host: {
    role: 'img',
    'data-tk': 'dot',
    '[attr.aria-label]': 'givenLabel ?? label()',
    '[attr.data-kind]': 'kind()',
    '[attr.data-scale]': 'scale()',
  },
})
export class Dot {
  readonly label = input.required<string>();
  readonly kind = input<NotificationKind>();
  readonly scale = input<Scale>();
  protected readonly givenLabel = given('aria-label');
}

@Directive({ selector: 'kbd[tkKbd]', host: { 'data-tk': 'kbd' } })
export class Kbd {}
