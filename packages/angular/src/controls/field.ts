import { Component, afterEveryRender, computed, contentChild, input, signal, forwardRef } from '@angular/core';
import { NgControl } from '@angular/forms';
import { createFieldBinding, hintId } from '@tiles-kit/binding';
import type { FieldApi } from '@tiles-kit/binding';
import type { FieldControl } from '@tiles-kit/components';
import { hostElement, useApi, useSync } from '../binding/control';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';
import { makeId } from '../binding/ids';
import { FIELD } from './context';
import type { FieldContext, Joined } from './context';

@Component({
  selector: '[tkField]',
  exportAs: 'tkField',
  imports: [Show],
  template: `
    <label [attr.for]="name()"
      ><ng-container *tkShow="label(); let text">{{ text }}</ng-container></label
    >
    @if (output(); as shown) {
      <output data-part="value" [attr.for]="shown.for" [textContent]="shown.text"></output>
    }
    <ng-content />
    @if (hint() != null) {
      <p data-part="hint" [attr.id]="hintName()">
        <ng-container *tkShow="hint(); let text">{{ text }}</ng-container>
      </p>
    }
    <p data-part="error"></p>
  `,
  host: { 'data-tk': 'field', '[attr.id]': 'null', '(input)': 'edited()' },
  providers: [{ provide: FIELD, useExisting: forwardRef(() => Field) }],
})
export class Field implements FieldContext {
  readonly label = input.required<Content>();
  readonly id = input<string>();
  readonly hint = input<Content>();
  readonly error = input<string | null>();
  readonly message = input<(control: FieldControl) => string>();

  private readonly shared = useApi<FieldApi>();
  readonly api = this.shared[0];

  private readonly bound = contentChild(NgControl);
  private readonly own = makeId();
  private readonly joined = signal<readonly Joined[]>([]);
  readonly name = computed(() => this.id() ?? this.own);
  readonly title = computed(() => {
    const label = this.label();
    return typeof label === 'string' ? label : undefined;
  });
  readonly hintName = computed(() => (this.hint() == null ? undefined : hintId(this.name())));
  protected readonly output = computed(() =>
    this.joined()
      .find((one) => one.output)
      ?.output?.(),
  );

  constructor() {
    const el = hostElement();
    const control = createFieldBinding(() => ({
      error: this.error(),
      message: this.message(),
      expose: this.shared[1],
    }));
    useSync(
      () => {
        for (const one of this.joined()) one.described();
        this.hintName();
        control.sync(el);
      },
      () => control.destroy(),
      true,
    );
    let wasTouched = false;
    afterEveryRender({
      mixedReadWrite: () => {
        const isTouched = this.bound()?.touched ?? false;
        if (wasTouched && !isTouched) {
          control.destroy();
          control.sync(el);
        }
        wasTouched = isTouched;
      },
    });
  }

  protected edited(): void {
    const error = this.error();
    if (error && this.bound()?.invalid) this.api()?.setError(error);
  }

  join(one: Joined): void {
    this.joined.update((all) => [...all, one]);
  }

  leave(one: Joined): void {
    this.joined.update((all) => all.filter((other) => other !== one));
  }
}
