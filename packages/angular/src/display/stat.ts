import { Component, computed, input } from '@angular/core';
import type { NotificationKind, Scale } from '@tiles-kit/components';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';

@Component({
  selector: '[tkStat]',
  imports: [Show],
  template: `
    <span data-part="caption"
      ><ng-container *tkShow="caption(); let text">{{ text }}</ng-container></span
    >
    <span data-part="value"
      ><ng-container *tkShow="value(); let text">{{ text }}</ng-container></span
    >
    @if (delta() != null) {
      <span data-part="delta" [attr.data-trend]="trend()" [attr.data-kind]="kind()">
        @if (trend()) {
          <span data-part="word">{{ word() }}</span>
        }
        <span
          ><ng-container *tkShow="delta(); let text">{{ text }}</ng-container></span
        >
      </span>
    }
    @if (icon() != null) {
      <span data-part="icon"
        ><ng-container *tkShow="icon(); let text">{{ text }}</ng-container></span
      >
    }
  `,
  host: { 'data-tk': 'stat', '[attr.data-scale]': 'scale()' },
})
export class Stat {
  readonly caption = input.required<Content>();
  readonly value = input.required<Content>();
  readonly delta = input<Content>();
  readonly trend = input<'up' | 'down'>();
  readonly kind = input<NotificationKind>();
  readonly trendLabel = input<string>();
  readonly icon = input<Content>();
  readonly scale = input<Scale>();
  protected readonly word = computed(() => `${this.trendLabel() ?? (this.trend() === 'down' ? 'Down' : 'Up')} `);
}
