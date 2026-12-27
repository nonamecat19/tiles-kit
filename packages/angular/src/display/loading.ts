import { Component, Directive, computed, input } from '@angular/core';
import type { Scale } from '@tiles-kit/components';
import { flag, num } from '../binding/attributes';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';

@Component({
  selector: '[tkSpinner]',
  imports: [Show],
  template: `<span [attr.data-part]="hideLabel() ? 'word' : 'label'"
    ><ng-container *tkShow="label(); let text">{{ text }}</ng-container></span
  >`,
  host: { role: 'status', 'data-tk': 'spinner', '[attr.data-scale]': 'scale()' },
})
export class Spinner {
  readonly label = input.required<Content>();
  readonly hideLabel = input(undefined, { transform: flag });
  readonly scale = input<Scale>();
}

@Directive({
  selector: '[tkSkeleton]',
  host: {
    'aria-hidden': 'true',
    'data-tk': 'skeleton',
    '[attr.data-shape]': `shape() ?? 'line'`,
    '[attr.data-scale]': 'scale()',
  },
})
export class Skeleton {
  readonly shape = input<'line' | 'block' | 'circle'>();
  readonly scale = input<Scale>();
}

@Component({
  selector: '[tkLoading]',
  imports: [Show, Skeleton],
  template: `
    <span data-part="word"
      ><ng-container *tkShow="label(); let text">{{ text }}</ng-container></span
    >
    <ng-content>
      @for (width of widths(); track $index) {
        <span tkSkeleton [style.width]="width"></span>
      }
    </ng-content>
  `,
  host: { role: 'status', 'aria-busy': 'true', 'data-tk': 'loading' },
})
export class Loading {
  readonly label = input.required<Content>();
  readonly lines = input(undefined, { transform: num });
  protected readonly widths = computed(() =>
    Array.from({ length: this.lines() ?? 3 }, (_, i, all = this.lines() ?? 3) =>
      i > 0 && i === all - 1 ? '60%' : null,
    ),
  );
}
