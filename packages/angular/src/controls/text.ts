import { isPlatformServer } from '@angular/common';
import {
  Component,
  Directive,
  PLATFORM_ID,
  Renderer2,
  ViewContainerRef,
  afterEveryRender,
  computed,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import type { AfterContentChecked, ComponentRef } from '@angular/core';
import { NgControl } from '@angular/forms';
import { textarea } from '@tiles-kit/components';
import type { Scale, TextareaOptions, Tone } from '@tiles-kit/components';
import type { Flag } from '../binding/attributes';
import { flag, given, num } from '../binding/attributes';
import { hostElement, useReset, useSync, useTurn, useWidget } from '../binding/control';
import { TextLink } from '../binding/form';
import { BOX, FieldPart } from './context';

type TextElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

@Directive({
  host: {
    '[attr.id]': 'name()',
    '[attr.aria-describedby]': 'described()',
    '[attr.data-tone]': 'tone()',
    '[attr.data-scale]': 'scale() ?? box?.scale()',
    '(input)': 'heard()',
  },
})
export abstract class TextPart<E extends TextElement> extends FieldPart {
  readonly tone = input<Tone>();
  readonly scale = input<Scale>();
  readonly value = input<string | number | null>();
  readonly valueChange = output<string>();

  readonly element = hostElement<E>();
  protected readonly box = inject(BOX, { optional: true });
  protected readonly renderer = inject(Renderer2);
  private readonly isFixed = given('value') !== null;
  private readonly turn = useTurn();

  constructor() {
    super();
    useSync(() => this.put());
    useReset(this.turn[1]);
  }

  override ngOnInit(): void {
    super.ngOnInit();
    const text = this.wanted();
    if (text === undefined || this.element.localName === 'select') return;
    if (this.element.localName === 'input') this.renderer.setAttribute(this.element, 'value', text);
    else this.renderer.setProperty(this.element, 'value', text);
  }

  protected put(): void {
    this.turn[0]();
    const text = this.wanted();
    if (text !== undefined && this.element.value !== text) this.element.value = text;
  }

  protected heard(): void {
    this.valueChange.emit(this.element.value);
    this.turn[1]();
  }

  private wanted(): string | undefined {
    const value = this.isFixed ? undefined : this.value();
    return value === undefined ? undefined : String(value ?? '');
  }
}

@Directive({ selector: 'input[tkInput]', exportAs: 'tkInput', host: { 'data-tk': 'input' } })
export class Input extends TextPart<HTMLInputElement> {}

@Directive({ selector: 'select[tkSelect]', exportAs: 'tkSelect', host: { 'data-tk': 'select' } })
export class Select extends TextPart<HTMLSelectElement> implements AfterContentChecked {
  private readonly control = inject(NgControl, { self: true, optional: true });
  private readonly isServer = isPlatformServer(inject(PLATFORM_ID));
  private isMarked = false;

  constructor() {
    super();
    afterEveryRender({ write: () => this.put() });
  }

  ngAfterContentChecked(): void {
    if (this.isMarked && !this.isServer) return;
    this.isMarked = true;
    const chosen: unknown = this.value() ?? this.control?.value;
    if (chosen == null) return;
    const all = [chosen].flat().map(String);
    for (const one of Array.from(this.element.querySelectorAll('option'))) {
      if (all.includes(one.getAttribute('value') ?? one.text)) this.renderer.setAttribute(one, 'selected', '');
      else this.renderer.removeAttribute(one, 'selected');
    }
  }
}

@Component({ selector: 'p[data-part="count"]', template: '' })
class Count {}

type Counter = (used: number, max: number | null) => string;

@Directive({
  selector: 'textarea[tkTextarea]',
  exportAs: 'tkTextarea',
  hostDirectives: [TextLink],
  host: { 'data-tk': 'input', '[attr.rows]': 'rows()', '[attr.data-rows]': 'rows()' },
})
export class Textarea extends TextPart<HTMLTextAreaElement> {
  readonly max = input(undefined, { transform: num });
  readonly rows = input(undefined, { transform: num });
  readonly count = input(undefined, {
    transform: (value: Flag | Counter) => (typeof value === 'function' ? value : flag(value)),
  });

  private readonly isCounted = computed(() => Boolean(this.count()));

  constructor() {
    super();
    const link = inject(TextLink, { self: true });
    const place = inject(ViewContainerRef);
    let shown: ComponentRef<Count> | null = null;
    effect(() => {
      if (this.isCounted()) shown ??= place.createComponent(Count);
      else {
        shown?.destroy();
        shown = null;
      }
    });

    let seen = '';
    const refresh = () => {
      link.writes();
      seen = this.element.value;
      control.widget?.refresh();
    };
    const control = useWidget<HTMLTextAreaElement, TextareaOptions, ReturnType<typeof textarea>>(() => {
      const count = this.count();
      return {
        create: (el, options) => textarea(el, options),
        options: { max: this.max(), text: typeof count === 'function' ? count : undefined },
        rebuild: String(this.isCounted()),
      };
    }, refresh);
    afterEveryRender({
      write: () => {
        if (this.element.value !== seen) refresh();
      },
    });
  }
}
