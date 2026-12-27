import { Component, computed, input, output, signal, forwardRef } from '@angular/core';
import type { Scale } from '@tiles-kit/components';
import { flag } from '../binding/attributes';
import { None, Show } from '../binding/content';
import type { Content } from '../binding/content';
import { Button } from '../controls/button';
import { Glyph } from '../controls/glyph';
import { DIALOG, DialogClose, DialogPart } from './dialog';

@Component({
  selector: 'dialog[tkConfirm]',
  exportAs: 'tkConfirm',
  imports: [Button, DialogClose, Glyph, None, Show],
  template: `
    <div data-part="panel">
      <h2 data-part="title" [attr.id]="own + '-title'">
        <ng-container *tkShow="title(); let text">{{ text }}</ng-container>
      </h2>
      @if (hasText()) {
        <div data-part="text" [attr.id]="own">
          <ng-content><ng-container tkNone (none)="hasText.set(false)" /></ng-content>
        </div>
      }
      <div data-part="actions">
        <button tkDialogClose [attr.aria-disabled]="busy() || null" (click)="busy() && $event.preventDefault()">
          <ng-container *tkShow="cancelLabel(); let text">{{ text }}</ng-container>
        </button>
        <button tkButton [kind]="danger() ? 'error' : undefined" [busy]="busy()" (click)="confirm()">
          @if (danger()) {
            <svg tkGlyph="danger"></svg>
          }
          <ng-container *tkShow="confirmLabel(); let text">{{ text }}</ng-container>
        </button>
      </div>
    </div>
  `,
  host: { role: 'alertdialog', '[attr.aria-describedby]': 'described()' },
  providers: [{ provide: DIALOG, useExisting: forwardRef(() => Confirm) }],
})
export class Confirm extends DialogPart {
  override readonly title = input.required<Content>();
  readonly confirmed = output();
  readonly cancelled = output();
  readonly confirmLabel = input<Content>('OK');
  readonly cancelLabel = input<Content>('Cancel');
  readonly danger = input(undefined, { transform: flag });
  readonly busy = input(undefined, { transform: flag });
  readonly ariaDescribedby = input<string>(undefined, { alias: 'aria-describedby' });

  protected override readonly usualScale: Scale = 's';
  protected readonly hasText = signal(true);
  protected readonly described = computed(() => this.ariaDescribedby() ?? (this.hasText() ? this.own : null));

  protected confirm(): void {
    if (!this.busy()) this.confirmed.emit();
  }

  protected canDismiss(): boolean {
    return false;
  }

  protected isLocked(): boolean {
    return this.busy() ?? false;
  }

  protected hasClosed(): void {
    this.cancelled.emit();
  }
}
