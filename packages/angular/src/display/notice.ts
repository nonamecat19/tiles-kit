import { Component, computed, input, signal } from '@angular/core';
import { KIND_WORDS } from '@tiles-kit/binding';
import type { HeadingLevel } from '@tiles-kit/binding';
import type { NotificationKind, Tone } from '@tiles-kit/components';
import { given } from '../binding/attributes';
import { None, Show } from '../binding/content';
import type { Content } from '../binding/content';
import { HEADINGS } from './header';

@Component({
  selector: '[tkNotice]',
  imports: [None, Show],
  template: `
    <span data-part="mark" aria-hidden="true"></span>
    <div data-part="content">
      @if (title() != null) {
        <p data-part="title">
          <span data-part="word">{{ said() }}</span><ng-container *tkShow="title(); let text">{{ text }}</ng-container>
        </p>
      }
      @if (hasText()) {
        <div data-part="text">
          @if (title() == null) {
            <span data-part="word">{{ said() }}</span>
          }
          <ng-content><ng-container tkNone (none)="hasText.set(false)" /></ng-content>
        </div>
      }
      @if (actions() != null) {
        <div data-part="actions">
          <ng-container *tkShow="actions(); let text">{{ text }}</ng-container>
        </div>
      }
    </div>
  `,
  host: {
    'data-tk': 'notice',
    '[attr.title]': 'null',
    '[attr.role]': `givenRole ?? (kind() === 'error' ? 'alert' : 'status')`,
    '[attr.data-kind]': `kind() ?? 'info'`,
    '[attr.data-tone]': 'tone()',
  },
})
export class Notice {
  readonly kind = input<NotificationKind>();
  readonly word = input<string>();
  readonly title = input<Content>();
  readonly actions = input<Content>();
  readonly tone = input<Tone>();
  protected readonly givenRole = given('role');
  protected readonly hasText = signal(true);
  protected readonly said = computed(() => `${this.word() ?? KIND_WORDS[this.kind() ?? 'info']}: `);
}

@Component({
  selector: '[tkEmpty]',
  imports: [None, Show],
  template: `
    <ng-container *tkShow="icon(); let text">{{ text }}</ng-container>
    @if (title() != null) {
      ${HEADINGS}
    }
    @if (hasText()) {
      <div data-part="text">
        <ng-content><ng-container tkNone (none)="hasText.set(false)" /></ng-content>
      </div>
    }
    @if (actions() != null) {
      <div data-part="actions">
        <ng-container *tkShow="actions(); let text">{{ text }}</ng-container>
      </div>
    }
  `,
  host: { 'data-tk': 'empty', '[attr.title]': 'null' },
})
export class Empty {
  readonly title = input<Content>();
  readonly icon = input<Content>();
  readonly actions = input<Content>();
  readonly level = input<HeadingLevel>();
  protected readonly hasText = signal(true);
}
