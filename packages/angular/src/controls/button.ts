import { Directive, HOST_TAG_NAME, computed, inject, input } from '@angular/core';
import { buttonMarks } from '@tiles-kit/binding';
import type { ButtonLook } from '@tiles-kit/binding';
import type { Scale, StatusKind, Tone } from '@tiles-kit/components';
import { flag, given } from '../binding/attributes';

@Directive({
  selector: 'button[tkButton], a[tkButton]',
  host: {
    'data-tk': 'button',
    '[attr.type]': 'type() ?? usual',
    '[attr.aria-busy]': 'busy() || givenBusy',
    '[attr.aria-pressed]': 'pressed() ?? givenPressed',
    '[attr.data-look]': `marks()['data-look']`,
    '[attr.data-kind]': `marks()['data-kind']`,
    '[attr.data-tone]': `marks()['data-tone']`,
    '[attr.data-scale]': `marks()['data-scale']`,
    '[attr.data-icon]': `marks()['data-icon']`,
  },
})
export class Button {
  readonly look = input<ButtonLook['look']>();
  readonly kind = input<StatusKind>();
  readonly tone = input<Tone>();
  readonly scale = input<Scale>();
  readonly icon = input(undefined, { transform: flag });
  readonly busy = input(undefined, { transform: flag });
  readonly pressed = input<boolean>();
  readonly type = input<string>();

  protected readonly usualLook: ButtonLook['look'] = undefined;
  protected readonly usual = inject(HOST_TAG_NAME) === 'button' ? 'button' : null;
  protected readonly givenBusy = given('aria-busy');
  protected readonly givenPressed = given('aria-pressed');
  protected readonly marks = computed(() =>
    buttonMarks({
      look: this.look() ?? this.usualLook,
      kind: this.kind(),
      tone: this.tone(),
      scale: this.scale(),
      icon: this.icon(),
    }),
  );
}
