import { Component, computed, input, output } from '@angular/core';
import { ratingWords } from '@tiles-kit/binding';
import type { Scale } from '@tiles-kit/components';
import { flag, num } from '../binding/attributes';
import { hostElement, useReset, useSync, useTurn } from '../binding/control';
import { FormLink, useFirst, useForm } from '../binding/form';
import { makeId } from '../binding/ids';
import { FieldPart } from './context';

@Component({
  selector: '[tkRating]',
  hostDirectives: [FormLink],
  template: `
    @if (readOnly()) {
      @for (step of steps(); track step) {
        <span data-part="star"></span>
      }
    } @else {
      @for (step of empty() === undefined ? steps() : [0].concat(steps()); track step) {
        <input
          type="radio"
          [attr.data-part]="step ? null : 'none'"
          [attr.name]="inputName() ?? own"
          [attr.value]="step"
          [attr.aria-label]="step ? words()(step, stars()) : empty()"
          [attr.required]="required() ? '' : null"
          [attr.disabled]="disabled() || form.disabled() ? '' : null"
          [attr.checked]="step === first() ? '' : null"
          (change)="choose(step)"
        />
      }
    }
  `,
  host: {
    'data-tk': 'rating',
    '[attr.role]': `readOnly() ? 'img' : 'radiogroup'`,
    '[attr.id]': 'name()',
    '[attr.aria-label]': 'title()',
    '[attr.aria-describedby]': 'described()',
    '[attr.data-scale]': 'scale()',
    '[style.--tk-rating]': 'readOnly() ? now() : null',
  },
})
export class Rating extends FieldPart {
  readonly value = input(undefined, { transform: num });
  readonly valueChange = output<number>();
  readonly defaultValue = input(undefined, { transform: num });
  readonly max = input(undefined, { transform: num });
  readonly inputName = input<string>(undefined, { alias: 'name' });
  readonly empty = input<string>();
  readonly words = input<(value: number, max: number) => string>(ratingWords);
  readonly readOnly = input(undefined, { transform: flag });
  readonly required = input(undefined, { transform: flag });
  readonly disabled = input(undefined, { transform: flag });
  readonly scale = input<Scale>();
  readonly ariaLabel = input<string>(undefined, { alias: 'aria-label' });

  protected readonly own = makeId();
  protected readonly form = useForm<number>();
  private readonly turn = useTurn();
  protected readonly stars = computed(() => this.max() ?? 5);
  protected readonly steps = computed(() => Array.from({ length: this.stars() }, (_, i) => i + 1));
  private readonly given = computed(() => {
    const written = this.form.written();
    return written ? (written.value ?? 0) : this.value();
  });
  protected readonly first = useFirst(() => this.given() ?? this.defaultValue() ?? 0);
  protected readonly now = computed(() => this.given() ?? this.first());
  protected readonly title = computed(
    () => this.ariaLabel() ?? (this.readOnly() ? this.words()(this.now(), this.stars()) : this.field?.title()),
  );

  constructor() {
    super();
    const el = hostElement();
    useReset(this.turn[1]);
    useSync(() => {
      this.turn[0]();
      this.steps();
      this.empty();
      this.form.written();
      const value = this.given();
      if (value === undefined || this.readOnly()) return;
      for (const one of el.querySelectorAll('input')) {
        const isChosen = Number(one.value) === value;
        if (one.checked !== isChosen) one.checked = isChosen;
      }
    });
  }

  protected choose(step: number): void {
    this.form.send(step);
    this.valueChange.emit(step);
    this.turn[1]();
  }
}
