import { NgTemplateOutlet } from '@angular/common';
import { Component, Directive, InjectionToken, computed, inject, input, output, forwardRef } from '@angular/core';
import { createDialogControl } from '@tiles-kit/binding';
import type { ButtonLook, DialogApi, DialogSubmitEvent } from '@tiles-kit/binding';
import type { Scale, Tone } from '@tiles-kit/components';
import { flag } from '../binding/attributes';
import { hostElement, listenLast, useApi, useSync, useTurn } from '../binding/control';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';
import { makeId } from '../binding/ids';
import { Button } from '../controls/button';
import { Glyph } from '../controls/glyph';

export interface DialogContext {
  close(value?: string): void;
}

export const DIALOG = new InjectionToken<DialogContext>('tk-dialog');

@Directive({
  selector: 'button[tkDialogClose]',
  host: { '[attr.value]': 'value()' },
})
export class DialogClose extends Button {
  readonly value = input<string>();
  protected override readonly usualLook: ButtonLook['look'] = 'line';

  constructor() {
    super();
    const dialog = inject(DIALOG, { optional: true });
    listenLast('click', (event) => {
      if (!event.defaultPrevented) dialog?.close(this.value());
    });
  }
}

@Directive({
  host: {
    'data-tk': 'dialog',
    '[attr.open]': 'null',
    '[attr.title]': 'null',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.aria-labelledby]': 'labelled()',
    '[attr.data-tone]': `tone() ?? 'c'`,
    '[attr.data-scale]': 'scale() ?? usualScale',
  },
})
export abstract class DialogPart implements DialogContext {
  readonly open = input.required({ transform: flag });
  readonly openChange = output<false>();
  readonly title = input<Content>();
  readonly tone = input<Tone>();
  readonly scale = input<Scale>();
  readonly ariaLabel = input<string>(undefined, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string>(undefined, { alias: 'aria-labelledby' });

  private readonly shared = useApi<DialogApi>();
  readonly api = this.shared[0];

  protected readonly usualScale: Scale | undefined = undefined;
  protected readonly own = makeId();
  protected readonly labelled = computed(
    () => this.ariaLabelledby() ?? (this.title() != null && !this.ariaLabel() ? `${this.own}-title` : null),
  );

  private readonly turn = useTurn();
  private readonly control = createDialogControl(
    () => ({
      open: this.open() ?? false,
      onClose: (value) => {
        this.openChange.emit(false);
        this.hasClosed(value);
      },
      onSubmit: (event) => this.hasSubmitted(event),
      dismiss: this.canDismiss(),
      locked: this.isLocked(),
      expose: this.shared[1],
    }),
    this.turn[1],
  );

  constructor() {
    const el = hostElement<HTMLDialogElement>();
    useSync(
      () => this.control.sync(el, this.turn[0]()),
      () => this.control.destroy(),
      true,
    );
  }

  close(value?: string): void {
    this.control.close(value);
  }

  protected abstract hasClosed(value: string): void;
  protected abstract canDismiss(): boolean | undefined;
  protected abstract isLocked(): boolean | undefined;
  protected hasSubmitted(_event: DialogSubmitEvent): void {}
}

@Component({
  selector: 'dialog[tkDialog]',
  exportAs: 'tkDialog',
  imports: [DialogClose, Glyph, NgTemplateOutlet, Show],
  template: `
    <ng-template #heading>
      @if (title() != null) {
        <h2 data-part="title" [attr.id]="own + '-title'">
          <ng-container *tkShow="title(); let text">{{ text }}</ng-container>
        </h2>
      }
    </ng-template>
    <ng-template #inside>
      @if (closeLabel() === undefined) {
        <ng-container [ngTemplateOutlet]="heading" />
      } @else {
        <div data-part="head">
          <ng-container [ngTemplateOutlet]="heading" />
          <button tkDialogClose data-part="close" look="plain" scale="s" icon [attr.aria-label]="closeLabel()">
            <svg tkGlyph="clear"></svg>
          </button>
        </div>
      }
      <ng-content />
      @if (actions() != null) {
        <div data-part="actions">
          <ng-container *tkShow="actions(); let text">{{ text }}</ng-container>
        </div>
      }
    </ng-template>
    @if (form() ?? true) {
      <form method="dialog" data-part="panel"><ng-container [ngTemplateOutlet]="inside" /></form>
    } @else {
      <div data-part="panel"><ng-container [ngTemplateOutlet]="inside" /></div>
    }
  `,
  host: { '[attr.data-side]': 'side()' },
  providers: [{ provide: DIALOG, useExisting: forwardRef(() => Dialog) }],
})
export class Dialog extends DialogPart {
  readonly closed = output<string>();
  readonly submitted = output<DialogSubmitEvent>();
  readonly actions = input<Content>();
  readonly side = input<'start' | 'end' | 'bottom'>();
  readonly closeLabel = input<string>();
  readonly dismiss = input(undefined, { transform: flag });
  readonly locked = input(undefined, { transform: flag });
  readonly form = input(undefined, { transform: flag });

  protected canDismiss(): boolean | undefined {
    return this.dismiss();
  }

  protected isLocked(): boolean | undefined {
    return this.locked();
  }

  protected hasClosed(value: string): void {
    this.closed.emit(value);
  }

  protected override hasSubmitted(event: DialogSubmitEvent): void {
    this.submitted.emit(event);
  }
}
