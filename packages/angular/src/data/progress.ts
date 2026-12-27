import { Component, Directive, computed, input } from '@angular/core';
import { createWidgetControl, progressLook } from '@tiles-kit/binding';
import { progress } from '@tiles-kit/components';
import type { Progress as ProgressWidget, ProgressOptions, Scale, StatusKind } from '@tiles-kit/components';
import { num } from '../binding/attributes';
import { hostElement, useSync } from '../binding/control';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';
import { makeId } from '../binding/ids';

@Directive()
export abstract class ProgressPart {
  readonly value = input.required<number | null>();
  readonly max = input(undefined, { transform: num });
  readonly format = input<ProgressOptions['format']>();
  readonly locale = input<string>();
  readonly waiting = input<string>();
  readonly kind = input<StatusKind>();
  readonly scale = input<Scale>();

  private readonly options = computed(() => ({
    value: this.value(),
    max: this.max(),
    format: this.format(),
    locale: this.locale(),
    waiting: this.waiting(),
  }));
  protected readonly view = computed(() => progressLook(this.options()));

  constructor() {
    const el = hostElement();
    const control = createWidgetControl<HTMLElement, ProgressOptions, ProgressWidget>(() => ({
      create: (node, options) => progress(node, options),
      options: this.options(),
    }));
    useSync(
      () => control.sync(el.querySelector('progress') ?? el),
      () => control.destroy(),
    );
  }
}

@Component({
  selector: '[tkProgress]',
  imports: [Show],
  template: `
    <label [attr.for]="id() ?? own"
      ><ng-container *tkShow="label(); let text">{{ text }}</ng-container></label
    >
    <span data-part="value" [textContent]="view().text ?? ''"></span>
    <progress
      data-tk="progress"
      [attr.id]="id() ?? own"
      [attr.data-kind]="kind()"
      [attr.data-scale]="scale()"
      [attr.max]="view().max"
      [attr.value]="view().value"
    ></progress>
  `,
  host: { 'data-tk': 'measure', '[attr.id]': 'null' },
})
export class Progress extends ProgressPart {
  readonly label = input.required<Content>();
  readonly id = input<string>();
  protected readonly own = makeId();
}

@Component({
  selector: '[tkRing]',
  template: `<span data-part="value" [textContent]="view().text ?? ''"></span>`,
  host: {
    'data-tk': 'ring',
    role: 'progressbar',
    'aria-valuemin': '0',
    '[attr.data-kind]': 'kind()',
    '[attr.data-scale]': 'scale()',
    '[attr.aria-label]': 'label()',
    '[attr.aria-valuemax]': 'view().max',
    '[attr.aria-valuenow]': 'view().value',
    '[style.--tk-progress]': 'view().share',
  },
})
export class Ring extends ProgressPart {
  readonly label = input.required<string>();
}
