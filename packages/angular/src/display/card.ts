import { NgTemplateOutlet } from '@angular/common';
import { Component, HOST_TAG_NAME, computed, inject, input, signal } from '@angular/core';
import type { HeadingLevel } from '@tiles-kit/binding';
import type { Scale, Tone } from '@tiles-kit/components';
import { flag, given } from '../binding/attributes';
import { None, Show } from '../binding/content';
import type { Content } from '../binding/content';
import { Header } from './header';

@Component({
  selector: '[tkCard]',
  imports: [Header, NgTemplateOutlet, None, Show],
  template: `
    <ng-template #inside>
      <ng-content><ng-container tkNone (none)="hasBody.set(false)" /></ng-content>
    </ng-template>
    <ng-template #below
      ><ng-container *tkShow="footer(); let text">{{ text }}</ng-container></ng-template
    >
    @if (isActive) {
      @if (hasTitle()) {
        <span data-tk="header" data-scale="s">
          <span data-part="text">
            @if (title() != null) {
              <span data-part="title"
                ><ng-container *tkShow="title(); let text">{{ text }}</ng-container></span
              >
            }
            @if (note() != null) {
              <span data-part="note"
                ><ng-container *tkShow="note(); let text">{{ text }}</ng-container></span
              >
            }
          </span>
        </span>
      }
      @if (hasBody()) {
        <span data-part="body"><ng-container [ngTemplateOutlet]="inside" /></span>
      }
      @if (footer() != null) {
        <span data-part="footer"><ng-container [ngTemplateOutlet]="below" /></span>
      }
    } @else {
      @if (hasTitle() || actions() != null) {
        <div tkHeader [title]="title()" [note]="note()" [actions]="actions()" [level]="level()" scale="s"></div>
      }
      @if (hasBody()) {
        <div data-part="body"><ng-container [ngTemplateOutlet]="inside" /></div>
      }
      @if (footer() != null) {
        <div data-part="footer"><ng-container [ngTemplateOutlet]="below" /></div>
      }
    }
  `,
  host: {
    'data-tk': 'card',
    '[attr.title]': 'null',
    '[attr.type]': 'type() ?? usual',
    '[attr.aria-pressed]': 'pressed() ?? givenPressed',
    '[attr.aria-current]': `isLink && current() ? 'page' : givenCurrent`,
    '[attr.data-look]': 'look()',
    '[attr.data-tone]': 'tone()',
    '[attr.data-scale]': 'scale()',
  },
})
export class Card {
  readonly title = input<Content>();
  readonly note = input<Content>();
  readonly footer = input<Content>();
  readonly actions = input<Content>();
  readonly level = input<HeadingLevel>(3);
  readonly look = input<'line'>();
  readonly tone = input<Tone>();
  readonly scale = input<Scale>();
  readonly current = input(undefined, { transform: flag });
  readonly pressed = input<boolean>();
  readonly type = input<string>();

  private readonly tag = inject(HOST_TAG_NAME);
  protected readonly isLink = this.tag === 'a';
  protected readonly isActive = this.isLink || this.tag === 'button';
  protected readonly usual = this.tag === 'button' ? 'button' : null;
  protected readonly givenPressed = given('aria-pressed');
  protected readonly givenCurrent = given('aria-current');
  protected readonly hasBody = signal(true);
  protected readonly hasTitle = computed(() => this.title() != null || this.note() != null);
}
