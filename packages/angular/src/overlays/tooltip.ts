import { Component, Directive, afterRenderEffect, computed, input, signal } from '@angular/core';
import type { Signal } from '@angular/core';
import { createWidgetControl, describedBy } from '@tiles-kit/binding';
import { tooltip } from '@tiles-kit/components';
import type { Tone, Tooltip as TooltipWidget, TooltipOptions } from '@tiles-kit/components';
import { flag, given, num } from '../binding/attributes';
import { hostElement, useSync } from '../binding/control';
import { makeId } from '../binding/ids';

@Component({
  selector: '[tkTooltip]',
  exportAs: 'tkTooltip',
  template: `<ng-content />`,
  host: {
    'data-tk': 'tooltip',
    role: 'tooltip',
    popover: 'manual',
    '[attr.id]': 'name()',
    '[attr.data-side]': 'side()',
    '[attr.data-tone]': 'tone()',
  },
})
export class Tooltip {
  readonly id = input<string>();
  readonly label = input(undefined, { transform: flag });
  readonly side = input<'top' | 'bottom' | 'start' | 'end'>();
  readonly tone = input<Tone>();
  readonly delay = input(undefined, { transform: num });

  private readonly own = makeId();
  readonly name = computed(() => this.id() ?? this.own);
  readonly trigger = signal<HTMLElement | null>(null);

  constructor() {
    const el = hostElement();
    const control = createWidgetControl<HTMLElement, TooltipOptions, TooltipWidget>(() => ({
      create: (node, options) => tooltip(node, options),
      options: { label: this.label() ?? false, delay: this.delay() },
      rebuild: this.name(),
      stale: (made) => made.trigger !== this.trigger(),
    }));
    useSync(
      () => control.sync(this.trigger() && el),
      () => control.destroy(),
      true,
    );
  }
}

@Directive({
  selector: '[tkTooltipFor]',
  host: { '[attr.aria-describedby]': 'described()', '[attr.aria-labelledby]': 'labelled()' },
})
export class TooltipFor {
  readonly tkTooltipFor = input.required<Tooltip>();
  readonly describes = computed(() => (this.tkTooltipFor().label() ? undefined : this.tkTooltipFor().name()));

  private readonly givenDescription = given('aria-describedby');
  private readonly givenLabel = given('aria-labelledby');
  private followed: Signal<string | undefined> | null = null;

  protected readonly described = computed(() =>
    this.followed ? this.followed() : describedBy(this.givenDescription, this.describes()),
  );
  protected readonly labelled = computed(() =>
    describedBy(this.givenLabel, this.tkTooltipFor().label() && this.tkTooltipFor().name()),
  );

  constructor() {
    const el = hostElement();
    afterRenderEffect({
      write: (onCleanup) => {
        const { trigger } = this.tkTooltipFor();
        trigger.set(el);
        onCleanup(() => trigger.update((now) => (now === el ? null : now)));
      },
    });
  }

  follow(described: Signal<string | undefined>): void {
    this.followed = described;
  }
}
