import { Component, input, output } from '@angular/core';
import type { OnInit } from '@angular/core';
import { createDisclosureControl } from '@tiles-kit/binding';
import type { DisclosureControl } from '@tiles-kit/binding';
import type { Scale, Tone } from '@tiles-kit/components';
import { flag } from '../binding/attributes';
import { hostElement, useSync, useTurn } from '../binding/control';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';

@Component({
  selector: 'details[tkDisclosure]',
  exportAs: 'tkDisclosure',
  imports: [Show],
  template: `
    <summary>
      <ng-container *tkShow="icon(); let text">{{ text }}</ng-container>
      <span data-part="title"
        ><ng-container *tkShow="title(); let text">{{ text }}</ng-container></span
      >
      @if (note() != null) {
        <span data-part="note"
          ><ng-container *tkShow="note(); let text">{{ text }}</ng-container></span
        >
      }
    </summary>
    <div data-part="body"><ng-content /></div>
  `,
  host: {
    'data-tk': 'disclosure',
    '[attr.title]': 'null',
    '[attr.open]': `isFirst ? '' : null`,
    '[attr.data-look]': 'look()',
    '[attr.data-tone]': 'tone()',
    '[attr.data-scale]': 'scale()',
    '(toggle)': 'toggled($event)',
  },
})
export class Disclosure implements OnInit {
  readonly title = input.required<Content>();
  readonly icon = input<Content>();
  readonly note = input<Content>();
  readonly open = input(undefined, { transform: flag });
  readonly defaultOpen = input(undefined, { transform: flag });
  readonly openChange = output<boolean>();
  readonly look = input<'cards'>();
  readonly tone = input<Tone>();
  readonly scale = input<Scale>();

  protected isFirst = false;
  private readonly el = hostElement<HTMLDetailsElement>();
  private readonly turn = useTurn();
  private control: DisclosureControl | null = null;

  constructor() {
    useSync(() => this.control?.sync(this.el, this.turn[0]()));
  }

  ngOnInit(): void {
    this.control = createDisclosureControl(
      () => ({
        open: this.open(),
        defaultOpen: this.defaultOpen(),
        onOpenChange: (open) => this.openChange.emit(open),
      }),
      this.turn[1],
    );
    this.isFirst = this.control.isOpen;
  }

  protected toggled(event: Event): void {
    if (event.target === this.el) this.control?.toggled(this.el);
  }
}
