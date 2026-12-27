import { Component, Renderer2, computed, contentChild, inject, input, output, forwardRef } from '@angular/core';
import type { AfterContentInit } from '@angular/core';
import { stepper } from '@tiles-kit/components';
import type { Scale, Stepper as StepperWidget } from '@tiles-kit/components';
import { num } from '../binding/attributes';
import { useReset, useSync, useTurn, useWidget } from '../binding/control';
import { FormLink, useForm, useStart } from '../binding/form';
import { Button } from './button';
import { BOX } from './context';
import { Glyph } from './glyph';
import { Input } from './text';

@Component({
  selector: '[tkStepper]',
  hostDirectives: [FormLink],
  imports: [Button, Glyph],
  template: `
    <button tkButton data-part="less" look="plain" icon tabindex="-1" [attr.aria-label]="words()?.less ?? 'Decrease'">
      <svg tkGlyph="less"></svg>
    </button>
    <ng-content />
    <button tkButton data-part="more" look="plain" icon tabindex="-1" [attr.aria-label]="words()?.more ?? 'Increase'">
      <svg tkGlyph="more"></svg>
    </button>
  `,
  host: { 'data-tk': 'stepper', 'data-part': 'box', '[attr.data-scale]': 'scale()', '(input)': 'heard($event)' },
  providers: [{ provide: BOX, useExisting: forwardRef(() => Stepper) }],
})
export class Stepper implements AfterContentInit {
  readonly value = input<number | null>();
  readonly valueChange = output<number | null>();
  readonly defaultValue = input(undefined, { transform: num });
  readonly scale = input<Scale>();
  readonly words = input<{ less?: string | undefined; more?: string | undefined }>();

  private readonly inner = contentChild.required(Input);
  private readonly renderer = inject(Renderer2);
  private readonly turn = useTurn();
  private readonly form = useForm<number | null>();
  private readonly begin = useStart();
  private readonly given = computed(() => {
    const written = this.form.written();
    return written ? written.value : this.value();
  });

  constructor() {
    useSync(() => {
      this.turn[0]();
      const isBound = this.form.written() !== null;
      const value = this.given();
      const { element } = this.inner();
      const text = String(value ?? '');
      if (value !== undefined && element.value !== text) element.value = text;
      if (isBound) element.disabled = this.form.disabled();
    });
    useReset(this.turn[1]);
    useWidget<HTMLElement, object, StepperWidget>(() => ({
      create: (el, options) => stepper(el, options),
      options: {},
      stale: ({ control }) => control !== this.inner().element,
    }));
  }

  ngAfterContentInit(): void {
    this.begin(() => {
      const isBound = this.form.written() !== null;
      const start = this.given() ?? (isBound ? '' : this.defaultValue());
      const { element } = this.inner();
      if (start !== undefined) this.renderer.setAttribute(element, 'value', String(start));
      if (isBound) this.renderer.setProperty(element, 'disabled', this.form.disabled());
    });
  }

  protected heard({ target }: Event): void {
    const { element } = this.inner();
    if (target !== element) return;
    const next = element.valueAsNumber;
    const value = Number.isNaN(next) ? null : next;
    this.form.send(value);
    this.valueChange.emit(value);
    this.turn[1]();
  }
}
