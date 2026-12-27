import { Component, Directive, Injectable, Renderer2, computed, inject, input, output, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import type { Scale } from '@tiles-kit/components';
import { flag, given } from '../binding/attributes';
import { hostElement, useReset, useSync, useTurn } from '../binding/control';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';
import { makeId } from '../binding/ids';
import { INVALID } from './context';

@Injectable({ providedIn: 'root' })
class Picked {
  readonly turn = signal(0);
}

@Directive({ host: { '[attr.data-scale]': 'scale() ?? row?.scale()', '(change)': 'heard()' } })
export abstract class TogglePart implements OnInit {
  readonly scale = input<Scale>();
  readonly checked = input(undefined, { transform: flag });
  readonly checkedChange = output<boolean>();

  protected readonly element = hostElement<HTMLInputElement>();
  protected readonly row = inject(Choice, { optional: true });
  private readonly renderer = inject(Renderer2);
  private readonly isFixed = given('checked') !== null;
  private readonly turn = useTurn();
  private readonly picked = inject(Picked);

  constructor(kind: 'checkbox' | 'radio') {
    if (given('type') !== kind) throw new Error(`tiles-kit: write type="${kind}" on this input, so that forms know it`);
    useSync(() => {
      this.turn[0]();
      if (kind === 'radio') this.picked.turn();
      const checked = this.checked();
      if (checked !== undefined && !this.isFixed && this.element.checked !== checked) this.element.checked = checked;
    });
    useReset(this.turn[1]);
  }

  ngOnInit(): void {
    if (this.checked() && !this.isFixed) this.renderer.setAttribute(this.element, 'checked', '');
  }

  protected heard(): void {
    this.checkedChange.emit(this.element.checked);
    this.turn[1]();
    this.picked.turn.update((n) => n + 1);
  }
}

@Component({
  selector: 'label[tkChoice]',
  imports: [Show],
  template: `
    <ng-content select="[tkCheckbox],[tkRadio]" />
    <span><ng-content /></span>
    @if (hint() != null) {
      <span data-part="hint"
        ><ng-container *tkShow="hint(); let text">{{ text }}</ng-container></span
      >
    }
    <ng-content select="[tkSwitch]" />
  `,
  host: { 'data-tk': 'choice', '[attr.data-scale]': 'scale()' },
})
export class Choice {
  readonly hint = input<Content>();
  readonly scale = input<Scale>();
}

@Directive({
  selector: 'input[tkCheckbox]',
  exportAs: 'tkCheckbox',
  host: { 'data-tk': 'checkbox', '[attr.aria-invalid]': 'invalid()' },
})
export class Checkbox extends TogglePart {
  readonly indeterminate = input(undefined, { transform: flag });
  protected readonly invalid = useInvalid();

  constructor() {
    super('checkbox');
    useSync(() => {
      this.checked();
      this.element.indeterminate = this.indeterminate() ?? false;
    });
  }
}

@Directive({
  selector: 'input[tkRadio]',
  exportAs: 'tkRadio',
  host: { 'data-tk': 'radio', '[attr.aria-invalid]': 'invalid()' },
})
export class Radio extends TogglePart {
  protected readonly invalid = useInvalid();

  constructor() {
    super('radio');
  }
}

@Directive({ selector: 'input[tkSwitch]', exportAs: 'tkSwitch', host: { 'data-tk': 'switch', role: 'switch' } })
export class Switch extends TogglePart {
  constructor() {
    super('checkbox');
  }
}

@Component({
  selector: 'fieldset[tkChoices]',
  imports: [Show],
  template: `
    <legend [attr.data-part]="hideLegend() ? 'say' : null">
      <ng-container *tkShow="legend(); let text">{{ text }}</ng-container>
    </legend>
    @if (hint() != null) {
      <p data-part="hint" [attr.id]="own + '-hint'">
        <ng-container *tkShow="hint(); let text">{{ text }}</ng-container>
      </p>
    }
    <ng-template #inside><ng-content /></ng-template>
    @if (look() === 'segments') {
      <div data-part="segments" [attr.data-scale]="scale()" [attr.data-wide]="wide() ? '' : null">
        <ng-container *tkShow="inside" />
      </div>
    } @else {
      <ng-container *tkShow="inside" />
    }
    @if (said() != null) {
      <p data-part="error" [attr.id]="own + '-error'">
        <ng-container *tkShow="said(); let text">{{ text }}</ng-container>
      </p>
    }
  `,
  host: { 'data-tk': 'choices', '[attr.aria-describedby]': 'described()' },
  providers: [{ provide: INVALID, useFactory: () => inject(Choices).isInvalid }],
})
export class Choices {
  readonly legend = input.required<Content>();
  readonly hideLegend = input(undefined, { transform: flag });
  readonly look = input<'segments'>();
  readonly scale = input<Scale>();
  readonly wide = input(undefined, { transform: flag });
  readonly hint = input<Content>();
  readonly error = input<Content>();
  readonly message = input<Content>();

  protected readonly own = makeId();
  private readonly givenDescription = given('aria-describedby');
  readonly isInvalid = computed(() => this.error() != null);
  protected readonly said = computed(() => this.error() ?? this.message());
  protected readonly described = computed(
    () =>
      this.givenDescription ??
      ([this.hint() != null && `${this.own}-hint`, this.said() != null && `${this.own}-error`]
        .filter(Boolean)
        .join(' ') ||
        null),
  );
}

function useInvalid() {
  const own = given('aria-invalid');
  const around = inject(INVALID, { optional: true });
  return computed(() => own ?? (around?.() ? 'true' : null));
}
