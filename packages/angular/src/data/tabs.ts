import { Component, input, output } from '@angular/core';
import type { OnInit } from '@angular/core';
import { createTabsControl } from '@tiles-kit/binding';
import type { TabsControl } from '@tiles-kit/binding';
import type { Scale } from '@tiles-kit/components';
import { flag } from '../binding/attributes';
import { hostElement, useSync } from '../binding/control';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';
import { makeId } from '../binding/ids';

export interface TabItem<Id extends string = string> {
  id: Id;
  label: Content;
  content: Content;
  disabled?: boolean | undefined;
}

@Component({
  selector: '[tkTabs]',
  imports: [Show],
  template: `
    <div data-part="list" [attr.aria-label]="label()">
      @for (item of items(); track item.id) {
        <button
          type="button"
          data-part="tab"
          [attr.aria-controls]="control?.panel(item.id)"
          [attr.disabled]="item.disabled ? '' : null"
        >
          <ng-container *tkShow="item.label; let text">{{ text }}</ng-container>
        </button>
      }
    </div>
    @for (item of items(); track item.id) {
      <div data-part="panel" [attr.id]="control?.panel(item.id)" [attr.hidden]="item.id === control?.first ? null : ''">
        <ng-container *tkShow="item.content; let text">{{ text }}</ng-container>
      </div>
    }
  `,
  host: {
    'data-tk': 'tabs',
    '[attr.data-look]': 'look()',
    '[attr.data-scale]': 'scale()',
    '[attr.data-vertical]': `vertical() ? '' : null`,
  },
})
export class Tabs<Id extends string = string> implements OnInit {
  readonly items = input.required<readonly TabItem<Id>[]>();
  readonly label = input.required<string>();
  readonly selected = input<NoInfer<Id>>();
  readonly selectedChange = output<Id>();
  readonly defaultSelected = input<NoInfer<Id>>();
  readonly manual = input(undefined, { transform: flag });
  readonly vertical = input(undefined, { transform: flag });
  readonly look = input<'line'>();
  readonly scale = input<Scale>();

  protected control: TabsControl | null = null;
  private readonly own = makeId();

  constructor() {
    const el = hostElement();
    useSync(
      () => this.control?.sync(el),
      () => this.control?.destroy(),
    );
  }

  ngOnInit(): void {
    this.control = createTabsControl<Id>(this.own, () => ({
      items: this.items(),
      selected: this.selected(),
      defaultSelected: this.defaultSelected(),
      onSelectedChange: (id) => this.selectedChange.emit(id),
      manual: this.manual(),
      vertical: this.vertical(),
    }));
  }
}
