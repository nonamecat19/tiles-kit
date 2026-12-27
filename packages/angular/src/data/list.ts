import { Component, Directive, HOST_TAG_NAME, ViewContainerRef, effect, inject, input } from '@angular/core';
import type { ComponentRef } from '@angular/core';
import type { Scale } from '@tiles-kit/components';
import { given } from '../binding/attributes';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';
import { flag } from '../binding/attributes';

@Component({
  selector: 'p[data-part="empty"]',
  imports: [Show],
  template: `<ng-container *tkShow="content(); let text">{{ text }}</ng-container>`,
})
class EmptyText {
  readonly content = input<Content>();
}

@Directive({
  selector: 'ul[tkList]',
  host: { role: 'list', 'data-tk': 'list', '[attr.data-look]': 'look()', '[attr.data-scale]': 'scale()' },
})
export class List {
  readonly look = input<'plain' | 'cards'>();
  readonly scale = input<Scale>();
  readonly empty = input<Content>();

  constructor() {
    const place = inject(ViewContainerRef);
    let shown: ComponentRef<EmptyText> | null = null;
    effect(() => {
      const empty = this.empty();
      if (empty == null) {
        shown?.destroy();
        shown = null;
        return;
      }
      shown ??= place.createComponent(EmptyText);
      shown.setInput('content', empty);
    });
  }
}

const BODY = `
  <span data-part="body">
    <span data-part="name"><ng-content /></span>
    @if (note() != null) {
      <span data-part="note"><ng-container *tkShow="note(); let text">{{ text }}</ng-container></span>
    }
  </span>
  @if (end() != null) {
    <span data-part="end"><ng-container *tkShow="end(); let text">{{ text }}</ng-container></span>
  }
`;

@Component({
  selector: 'li[tkListRow], a[tkListRow], button[tkListRow]',
  imports: [Show],
  template: `<ng-container *tkShow="icon(); let text">{{ text }}</ng-container
    >${BODY}`,
  host: {
    'data-part': 'row',
    '[attr.type]': 'type() ?? usual',
    '[attr.aria-current]': 'current() ? word : givenCurrent',
  },
})
export class ListRow {
  readonly icon = input<Content>();
  readonly note = input<Content>();
  readonly end = input<Content>();
  readonly current = input(undefined, { transform: flag });
  readonly type = input<string>();

  private readonly tag = inject(HOST_TAG_NAME);
  protected readonly usual = this.tag === 'button' ? 'button' : null;
  protected readonly word = this.tag === 'a' ? 'page' : 'true';
  protected readonly givenCurrent = given('aria-current');
}

@Component({
  selector: 'label[tkListTask]',
  imports: [Show],
  template: `<ng-content select="input" />${BODY}`,
  host: { 'data-part': 'row' },
})
export class ListTask {
  readonly note = input<Content>();
  readonly end = input<Content>();
}
