import { NgTemplateOutlet } from '@angular/common';
import { Component, EventEmitter, Output, afterRenderEffect, computed, inject, input } from '@angular/core';
import { same, tileMarks, tileOptions } from '@tiles-kit/binding';
import type { TileLook } from '@tiles-kit/binding';
import { Wall } from './wall';

@Component({
  selector: '[tkTile]',
  imports: [NgTemplateOutlet],
  template: `
    <ng-template #inside><ng-content /></ng-template>
    @if (press.observed) {
      <button data-in="" data-bare="" type="button" [attr.aria-label]="name()" (click)="press.emit($event)">
        <ng-container [ngTemplateOutlet]="inside" />
      </button>
    } @else {
      <div data-in=""><ng-container [ngTemplateOutlet]="inside" /></div>
    }
  `,
  host: {
    '[attr.id]': 'null',
    '[attr.aria-label]': 'press.observed ? null : name()',
    '[attr.slot]': 'null',
    '[attr.data-tile]': 'id()',
    '[attr.data-w]': `marks()['data-w']`,
    '[attr.data-h]': `marks()['data-h']`,
    '[attr.data-cut]': `marks()['data-cut']`,
    '[attr.data-cut-w]': `marks()['data-cut-w']`,
    '[attr.data-cut-h]': `marks()['data-cut-h']`,
    '[attr.data-tone]': 'tone()',
    '[attr.data-slot]': 'slot()',
    '[attr.data-area]': 'area()',
    '[attr.data-mat]': 'material()',
    '[attr.data-label]': 'label()',
  },
})
export class Tile {
  readonly id = input.required<string>();
  readonly size = input<TileLook['size']>();
  readonly sizePlain = input<TileLook['sizePlain']>();
  readonly tone = input<TileLook['tone']>();
  readonly cut = input<TileLook['cut']>();
  readonly slot = input<string>();
  readonly area = input<string>();
  readonly material = input<TileLook['material']>();
  readonly label = input<string>();
  readonly name = input<string | null>(undefined, { alias: 'aria-label' });
  @Output() readonly press = new EventEmitter<MouseEvent>();

  protected readonly marks = computed(() => tileMarks({ id: this.id(), size: this.size(), cut: this.cut() }));

  constructor() {
    const registry = inject<Wall>(Wall, { optional: true })?.registry;
    const options = computed(
      () => tileOptions({ id: '', size: this.size(), sizePlain: this.sizePlain(), cut: this.cut() }),
      { equal: same },
    );
    afterRenderEffect({
      write: (onCleanup) => {
        if (registry) onCleanup(registry.add(this.id(), options()));
      },
    });
  }
}
