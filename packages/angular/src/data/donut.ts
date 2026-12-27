import { Component, EventEmitter, Output, computed, input, untracked } from '@angular/core';
import { donut, donutView } from '@tiles-kit/components';
import type { Donut as DonutWidget, DonutItem, DonutOptions, Scale } from '@tiles-kit/components';
import { flag } from '../binding/attributes';
import { useWidget } from '../binding/control';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';
import type { ItemSelect } from './bars';

@Component({
  selector: 'figure[tkDonut]',
  imports: [Show],
  template: `
    <figcaption>
      <ng-container *tkShow="label(); let text">{{ text }}</ng-container>
    </figcaption>
    <div data-part="plot">
      <div data-part="disc" [attr.data-empty]="first().total > 0 ? null : ''">
        @for (row of first().rows; track $index) {
          @if (row.fill || row.edge) {
            <span
              data-part="arc"
              [attr.data-slot]="row.slot"
              [attr.data-tone]="row.tone"
              [style.--tk-fill]="row.fill || null"
              [style.--tk-edge]="row.edge"
            ></span>
          }
        }
        @if (first().total > 0) {
          @if (first().center; as middle) {
            <div data-part="center">
              @if (middle.value) {
                <span data-part="value" [style.--tk-n]="middle.length">{{ middle.value }}</span>
              }
              &ngsp;
              @if (middle.label) {
                <span data-part="label">{{ middle.label }}</span>
              }
            </div>
          }
        } @else {
          <div data-part="none">{{ first().empty }}</div>
        }
      </div>
      <ul role="list" data-part="legend">
        @for (row of first().rows; track $index) {
          <li
            data-part="item"
            [attr.data-selected]="$index === first().selected ? '' : null"
            [attr.data-empty]="row.to > row.from ? null : ''"
          >
            <span data-part="swatch" [attr.data-slot]="row.slot" [attr.data-tone]="row.tone"></span>
            <span data-part="label">{{ row.label }}</span>&ngsp;<span data-part="value">{{ row.text }}</span
            >&ngsp;<span data-part="share">{{ row.percent }}</span>
          </li>
        }
      </ul>
    </div>
  `,
  host: {
    'data-tk': 'donut',
    '[attr.data-look]': `look() === 'pie' ? 'pie' : null`,
    '[attr.data-legend]': `(legend() ?? true) ? null : 'off'`,
    '[attr.data-scale]': 'scale()',
  },
})
export class Donut<T extends DonutItem = DonutItem> {
  readonly data = input.required<readonly T[]>();
  readonly label = input.required<Content>();
  readonly look = input<DonutOptions['look']>();
  readonly format = input<DonutOptions['format']>();
  readonly locale = input<string>();
  readonly empty = input<string>();
  readonly center = input<DonutOptions['center']>();
  readonly legend = input(undefined, { transform: flag });
  readonly selected = input<number | null>();
  readonly scale = input<Scale>();
  @Output() readonly itemSelect = new EventEmitter<ItemSelect<T>>();

  protected readonly first = computed(() =>
    untracked(() => {
      const [data, look, selected, center] = [this.data(), this.look() ?? 'ring', this.selected(), this.center()];
      const { rows, total } = donutView({
        data,
        look,
        format: this.format(),
        locale: this.locale() ?? 'en',
        empty: this.empty(),
        selected,
      });
      const middle = look === 'ring' && center ? { ...center, length: [...(center.value ?? '')].length } : null;
      return { rows, total, selected, center: middle, empty: this.empty() ?? 'No data' };
    }),
  );

  constructor() {
    useWidget<HTMLElement, DonutOptions<T>, DonutWidget<T>>(() => ({
      create: (el, options) => donut(el, options),
      options: {
        data: this.data(),
        look: this.look() ?? 'ring',
        format: this.format(),
        locale: this.locale(),
        empty: this.empty(),
        center: this.center() ?? null,
        legend: this.legend() ?? true,
        selected: this.selected(),
        onSelect: this.itemSelect.observed ? (item, index) => this.itemSelect.emit({ item, index }) : undefined,
      },
    }));
  }
}
