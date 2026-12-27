import { Component, Directive, HOST_TAG_NAME, inject, input, output } from '@angular/core';
import { menu } from '@tiles-kit/components';
import { flag, given } from '../binding/attributes';
import { listenLast } from '../binding/control';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';
import { makeId } from '../binding/ids';
import { FloatPart } from './float';

@Component({
  selector: '[tkMenu]',
  exportAs: 'tkMenu',
  template: `<div data-part="panel"><ng-content /></div>`,
  host: { role: 'menu', 'data-tk': 'menu' },
})
export class Menu extends FloatPart {
  constructor() {
    super((el, options) => menu(el, options), { check: false });
  }
}

const ITEM = `
  <ng-container *tkShow="icon(); let text">{{ text }}</ng-container>
  <span data-part="body">
    <ng-content />
    @if (note() != null) {
      <span data-part="note"><ng-container *tkShow="note(); let text">{{ text }}</ng-container></span>
    }
  </span>
  @if (end() != null) {
    <span data-part="end"><ng-container *tkShow="end(); let text">{{ text }}</ng-container></span>
  }
`;

@Directive({
  host: {
    tabindex: '-1',
    'data-part': 'item',
    '[attr.type]': 'type() ?? usual',
    '[attr.disabled]': 'null',
    '[attr.aria-disabled]': 'disabled() || givenDisabled',
    '[attr.data-danger]': `danger() ? '' : null`,
  },
})
export abstract class ItemPart {
  readonly icon = input<Content>();
  readonly note = input<Content>();
  readonly end = input<Content>();
  readonly danger = input(undefined, { transform: flag });
  readonly disabled = input(undefined, { transform: flag });
  readonly type = input<string>();
  protected readonly usual = inject(HOST_TAG_NAME) === 'button' ? 'button' : null;
  protected readonly givenDisabled = given('aria-disabled');
}

@Component({
  selector: 'button[tkMenuItem], a[tkMenuItem]',
  imports: [Show],
  template: ITEM,
  host: { role: 'menuitem' },
})
export class MenuItem extends ItemPart {}

@Component({
  selector: 'button[tkMenuCheck]',
  imports: [Show],
  template: ITEM,
  host: { role: 'menuitemcheckbox', '[attr.aria-checked]': 'checked() ?? false' },
})
export class MenuCheck extends ItemPart {
  readonly checked = input.required({ transform: flag });
  readonly checkedChange = output<boolean>();

  constructor() {
    super();
    listenLast('click', (event) => {
      if (!event.defaultPrevented) this.checkedChange.emit(!this.checked());
    });
  }
}

@Component({
  selector: 'button[tkMenuRadio]',
  imports: [Show],
  template: ITEM,
  host: { role: 'menuitemradio', '[attr.aria-checked]': 'checked() ?? false' },
})
export class MenuRadio extends ItemPart {
  readonly checked = input.required({ transform: flag });
}

@Component({
  selector: '[tkMenuGroup]',
  imports: [Show],
  template: `
    <span data-part="label" [attr.id]="own"
      ><ng-container *tkShow="label(); let text">{{ text }}</ng-container></span
    >
    <ng-content />
  `,
  host: { role: 'group', '[attr.aria-labelledby]': 'labelled' },
})
export class MenuGroup {
  readonly label = input.required<Content>();
  protected readonly own = makeId();
  protected readonly labelled = given('aria-labelledby') ?? this.own;
}
