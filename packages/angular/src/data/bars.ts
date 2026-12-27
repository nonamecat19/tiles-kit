import { Component, EventEmitter, Output, computed, input, untracked } from '@angular/core';
import { barShares } from '@tiles-kit/binding';
import { bars } from '@tiles-kit/components';
import type { Bars as BarsWidget, BarsItem, BarsOptions, Scale } from '@tiles-kit/components';
import { flag, num } from '../binding/attributes';
import { useWidget } from '../binding/control';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';

export interface ItemSelect<T> {
  readonly item: T;
  readonly index: number;
}

@Component({
  selector: 'figure[tkBars]',
  imports: [Show],
  template: `
    <figcaption>
      <ng-container *tkShow="label(); let text">{{ text }}</ng-container>
    </figcaption>
    <ul role="list" data-part="plot" [style.--tk-n]="first().length">
      @for (bar of first(); track $index) {
        <li data-part="bar" [style.--tk-to]="bar.share">
          <span data-part="label">{{ bar.label }}</span>&ngsp;<span data-part="value">{{ bar.value }}</span>
        </li>
      }
    </ul>
  `,
  host: { 'data-tk': 'bars', '[attr.data-look]': `look() === 'rows' ? 'rows' : null`, '[attr.data-scale]': 'scale()' },
})
export class Bars<T extends BarsItem = BarsItem> {
  readonly data = input.required<readonly T[]>();
  readonly label = input.required<Content>();
  readonly look = input<BarsOptions['look']>();
  readonly format = input<BarsOptions['format']>();
  readonly short = input<BarsOptions['short']>();
  readonly labels = input<BarsOptions['labels']>();
  readonly min = input(undefined, { transform: num });
  readonly max = input(undefined, { transform: num });
  readonly highlight = input<BarsOptions['highlight']>();
  readonly grid = input(undefined, { transform: flag });
  readonly mark = input<BarsOptions['mark']>();
  readonly empty = input<string>();
  readonly locale = input<string>();
  readonly scale = input<Scale>();
  @Output() readonly itemSelect = new EventEmitter<ItemSelect<T>>();

  protected readonly first = computed(() =>
    untracked(() => {
      const shares = barShares(this.data(), this.max());
      return this.data().map(({ label, value }, i) => ({ label, value, share: shares[i] }));
    }),
  );

  constructor() {
    useWidget<HTMLElement, BarsOptions<T>, BarsWidget<T>>(() => ({
      create: (el, options) => bars(el, options),
      options: {
        data: this.data(),
        look: this.look() ?? 'columns',
        format: this.format(),
        short: this.short(),
        labels: this.labels(),
        min: this.min(),
        max: this.max(),
        highlight: this.highlight(),
        grid: this.grid(),
        mark: this.mark(),
        empty: this.empty(),
        locale: this.locale(),
        onSelect: this.itemSelect.observed ? (item, index) => this.itemSelect.emit({ item, index }) : undefined,
      },
    }));
  }
}
