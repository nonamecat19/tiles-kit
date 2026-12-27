import { Component, computed, input, output, untracked } from '@angular/core';
import { range, rangeView } from '@tiles-kit/components';
import type { Range as RangeWidget, RangeOptions, Scale } from '@tiles-kit/components';
import type { Numeric } from '../binding/attributes';
import { flag, num } from '../binding/attributes';
import { hostElement, useReset, useSync, useTurn, useWidget } from '../binding/control';
import { FormLink, useFirst, useForm } from '../binding/form';
import { makeId } from '../binding/ids';
import { FieldPart } from './context';

export type RangeValue = readonly [low: number, high: number];

@Component({
  selector: '[tkRange]',
  hostDirectives: [FormLink],
  template: `@for (end of ends; track end) {
    <input
      type="range"
      data-tk="slider"
      [attr.id]="end ? base() + '-to' : base()"
      [attr.aria-label]="labels()[end]"
      [attr.aria-valuetext]="format() ? view().texts[end] : null"
      [attr.name]="names()?.[end]"
      [attr.min]="low()"
      [attr.max]="high()"
      [attr.step]="step()"
      [attr.disabled]="disabled() || form.disabled() ? '' : null"
      [attr.value]="first()[end]"
      [attr.data-scale]="scale()"
      [style.--_v]="view().shares[end]"
    />
  }`,
  host: {
    role: 'group',
    'data-tk': 'range',
    '[attr.id]': 'null',
    '[attr.aria-label]': 'ariaLabel() ?? field?.title()',
    '[attr.aria-describedby]': 'described()',
    '[style.--_lo]': 'least()',
    '[style.--_hi]': 'most()',
    '(input)': 'heard()',
  },
})
export class Range extends FieldPart {
  readonly value = input<RangeValue>();
  readonly valueChange = output<[low: number, high: number]>();
  readonly defaultValue = input<RangeValue>();
  readonly min = input(undefined, { transform: num });
  readonly max = input(undefined, { transform: num });
  readonly step = input(undefined, { transform: (value: Numeric | 'any') => (value === 'any' ? value : num(value)) });
  readonly gap = input(undefined, { transform: num });
  readonly format = input<(value: number) => string>();
  readonly text = input<(low: number, high: number) => string>();
  readonly inputName = input<string | readonly [low: string, high: string]>(undefined, { alias: 'name' });
  readonly labels = input<readonly [low: string, high: string]>(['From', 'To']);
  readonly disabled = input(undefined, { transform: flag });
  readonly scale = input<Scale>();
  readonly ariaLabel = input<string>(undefined, { alias: 'aria-label' });

  protected readonly ends = [0, 1] as const;
  private readonly own = makeId();
  private readonly el = hostElement();
  private readonly turn = useTurn();
  protected readonly form = useForm<RangeValue>();
  private readonly start = computed<RangeValue>(() =>
    untracked(() => this.defaultValue() ?? [this.low(), this.high()]),
  );

  protected readonly low = computed(() => this.min() ?? 0);
  protected readonly high = computed(() => this.max() ?? 100);
  protected readonly base = computed(() => this.name() ?? this.own);
  private readonly now = computed(() => {
    const written = this.form.written();
    return written ? (written.value ?? this.start()) : this.value();
  });
  protected readonly first = useFirst(() => this.now() ?? this.start());
  protected readonly names = computed(() => {
    const name = this.inputName();
    return typeof name === 'string' ? [name, name] : name;
  });
  protected readonly view = computed(() =>
    rangeView({
      value: this.now() ?? this.start(),
      min: this.low(),
      max: this.high(),
      format: this.format(),
      text: this.text(),
    }),
  );
  protected readonly least = computed(() => Math.min(...this.view().shares));
  protected readonly most = computed(() => Math.max(...this.view().shares));
  override readonly output = computed(() => ({ for: `${this.base()} ${this.base()}-to`, text: this.view().text }));

  constructor() {
    super();
    useSync(() => {
      this.turn[0]();
      this.form.written();
      this.low();
      this.high();
      this.step();
      const value = this.now();
      if (!value) return;
      this.inputs().forEach((one, i) => {
        if (one.value !== String(value[i])) one.value = String(value[i]);
      });
    });
    useReset(this.turn[1]);
    useWidget<HTMLElement, RangeOptions, RangeWidget>(
      () => ({
        create: (el, options) => range(el, options),
        options: { gap: this.gap(), format: this.format(), text: this.text() },
        rebuild: String(this.field !== null),
      }),
      (widget) => {
        this.view();
        this.turn[0]();
        widget?.refresh();
      },
    );
  }

  protected heard(): void {
    const [low, high] = this.inputs();
    if (!low || !high) return;
    const value: [number, number] = [low.valueAsNumber, high.valueAsNumber];
    this.form.send(value);
    this.valueChange.emit(value);
    this.turn[1]();
  }

  private inputs(): HTMLInputElement[] {
    return [...this.el.querySelectorAll('input')];
  }
}
