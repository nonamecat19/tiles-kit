import {
  Component,
  Directive,
  Renderer2,
  ViewContainerRef,
  afterEveryRender,
  computed,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import type { AfterContentInit, ComponentRef } from '@angular/core';
import { slider, sliderView } from '@tiles-kit/components';
import type { Scale, SliderOptions } from '@tiles-kit/components';
import { given, num } from '../binding/attributes';
import { hostElement, useReset, useSync, useTurn, useWidget } from '../binding/control';
import { FormLink, useForm, useStart } from '../binding/form';
import { makeId } from '../binding/ids';
import { FieldPart } from './context';

export interface SliderMark {
  readonly value: number;
  readonly label?: string | undefined;
}

@Component({
  selector: 'datalist',
  template: `@for (mark of marks(); track mark.value) {
    <option [attr.value]="mark.value">{{ mark.label }}</option>
  }`,
  host: { '[attr.id]': 'name()' },
})
class Marks {
  readonly name = input<string>();
  readonly marks = input<readonly SliderMark[]>([]);
}

@Directive({
  selector: 'input[tkSlider]',
  hostDirectives: [FormLink],
  exportAs: 'tkSlider',
  host: {
    type: 'range',
    'data-tk': 'slider',
    '[attr.id]': 'name()',
    '[attr.aria-describedby]': 'described()',
    '[attr.min]': 'low()',
    '[attr.max]': 'high()',
    '[attr.list]': 'list()',
    '[attr.data-scale]': 'scale()',
    '[style.--_v]': 'view().share',
    '(input)': 'heard()',
  },
})
export class Slider extends FieldPart implements AfterContentInit {
  readonly value = input(undefined, { transform: num });
  readonly valueChange = output<number>();
  readonly defaultValue = input(undefined, { transform: num });
  readonly min = input(undefined, { transform: num });
  readonly max = input(undefined, { transform: num });
  readonly scale = input<Scale>();
  readonly format = input<(value: number) => string>();
  readonly marks = input<readonly SliderMark[]>();

  private readonly el = hostElement<HTMLInputElement>();
  private readonly renderer = inject(Renderer2);
  private readonly own = makeId();
  private readonly isFixed = given('value') !== null;
  private readonly turn = useTurn();
  private readonly form = useForm<number>();
  private readonly begin = useStart();
  private readonly given = computed(() => {
    const written = this.form.written();
    return written ? (written.value ?? this.middle()) : this.value();
  });
  private readonly middle = computed(() => this.defaultValue() ?? this.low() + (this.high() - this.low()) / 2);

  protected readonly low = computed(() => this.min() ?? 0);
  protected readonly high = computed(() => this.max() ?? 100);
  protected readonly list = computed(() => (this.marks() ? `${this.name() ?? this.own}-marks` : undefined));
  protected readonly view = computed(() =>
    sliderView({
      value: this.given() ?? this.middle(),
      min: this.low(),
      max: this.high(),
      format: this.format(),
    }),
  );
  override readonly output = computed(() => ({ for: this.name() ?? '', text: this.view().text }));

  constructor() {
    super();
    const place = inject(ViewContainerRef);
    let shown: ComponentRef<Marks> | null = null;
    effect(() => {
      const marks = this.marks();
      if (!marks) {
        shown?.destroy();
        shown = null;
        return;
      }
      shown ??= place.createComponent(Marks);
      shown.setInput('name', this.list());
      shown.setInput('marks', marks);
    });

    let isStarted = false;
    useSync(() => {
      this.turn[0]();
      if (this.form.written()) this.el.disabled = this.form.disabled();
      if (!isStarted && this.given() === undefined) this.put(this.defaultValue());
      isStarted = true;
    });
    afterEveryRender({ write: () => this.put(this.given()) });
    useReset(this.turn[1]);
    useWidget<HTMLInputElement, SliderOptions, ReturnType<typeof slider>>(
      () => ({
        create: (el, options) => slider(el, options),
        options: { format: this.format() },
        rebuild: String(this.field !== null),
      }),
      (widget) => {
        this.view();
        this.turn[0]();
        widget?.refresh();
      },
    );
  }

  ngAfterContentInit(): void {
    this.begin(() => {
      const isBound = this.form.written() !== null;
      const start = this.given() ?? this.defaultValue();
      if ((!this.isFixed || isBound) && start !== undefined)
        this.renderer.setAttribute(this.el, 'value', String(start));
      if (isBound) this.renderer.setProperty(this.el, 'disabled', this.form.disabled());
    });
  }

  private put(value: number | undefined): void {
    if (this.isFixed && !this.form.written()) return;
    if (value !== undefined && this.el.value !== String(value)) this.el.value = String(value);
  }

  protected heard(): void {
    this.form.send(this.el.valueAsNumber);
    this.valueChange.emit(this.el.valueAsNumber);
    this.turn[1]();
  }
}
