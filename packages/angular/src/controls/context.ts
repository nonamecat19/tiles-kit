import { DestroyRef, Directive, InjectionToken, computed, inject, input } from '@angular/core';
import type { OnInit, Signal } from '@angular/core';
import { describedBy } from '@tiles-kit/binding';
import type { Scale } from '@tiles-kit/components';
import { TooltipFor } from '../overlays/tooltip';

export interface Output {
  readonly for: string;
  readonly text: string;
}

export interface Joined {
  readonly described: Signal<string | undefined>;
  readonly output?: Signal<Output> | undefined;
}

export interface FieldContext {
  readonly name: Signal<string>;
  readonly title: Signal<string | undefined>;
  readonly hintName: Signal<string | undefined>;
  join(one: Joined): void;
  leave(one: Joined): void;
}

export interface BoxContext {
  readonly scale: Signal<Scale | undefined>;
}

export const FIELD = new InjectionToken<FieldContext>('tk-field');
export const BOX = new InjectionToken<BoxContext>('tk-box');
export const INVALID = new InjectionToken<Signal<boolean>>('tk-invalid');

@Directive()
export abstract class FieldPart implements Joined, OnInit {
  readonly id = input<string>();
  readonly describing = input<string | null>(undefined, { alias: 'aria-describedby' });
  readonly output?: Signal<Output> | undefined;

  protected readonly field = inject(FIELD, { optional: true });
  private readonly tip = inject(TooltipFor, { self: true, optional: true });
  readonly name = computed(() => this.id() ?? this.field?.name());
  readonly described = computed(() => describedBy(this.describing(), this.tip?.describes(), this.field?.hintName()));

  constructor() {
    this.tip?.follow(this.described);
    inject(DestroyRef).onDestroy(() => this.field?.leave(this));
  }

  ngOnInit(): void {
    this.field?.join(this);
  }
}
