import { isPlatformServer } from '@angular/common';
import { Component, HOST_TAG_NAME, PLATFORM_ID, computed, inject, input } from '@angular/core';
import { headerScale } from '@tiles-kit/binding';
import type { HeadingLevel } from '@tiles-kit/binding';
import type { Scale } from '@tiles-kit/components';
import { flag } from '../binding/attributes';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';

export const HEADINGS = `
  @switch (level()) {
    @case (1) {
      <h1 data-part="title"><ng-container *tkShow="title(); let text">{{ text }}</ng-container></h1>
    }
    @case (2) {
      <h2 data-part="title"><ng-container *tkShow="title(); let text">{{ text }}</ng-container></h2>
    }
    @case (3) {
      <h3 data-part="title"><ng-container *tkShow="title(); let text">{{ text }}</ng-container></h3>
    }
    @case (4) {
      <h4 data-part="title"><ng-container *tkShow="title(); let text">{{ text }}</ng-container></h4>
    }
    @case (5) {
      <h5 data-part="title"><ng-container *tkShow="title(); let text">{{ text }}</ng-container></h5>
    }
    @case (6) {
      <h6 data-part="title"><ng-container *tkShow="title(); let text">{{ text }}</ng-container></h6>
    }
    @default {
      <p data-part="title"><ng-container *tkShow="title(); let text">{{ text }}</ng-container></p>
    }
  }
`;

@Component({
  selector: '[tkHeader]',
  imports: [Show],
  template: `
    <div data-part="text">
      @if (title() != null) {
        ${HEADINGS}
      }
      @if (note() != null) {
        <p data-part="note">
          <ng-container *tkShow="note(); let text">{{ text }}</ng-container>
        </p>
      }
    </div>
    @if (actions() != null) {
      <div data-part="actions">
        <ng-container *tkShow="actions(); let text">{{ text }}</ng-container>
      </div>
    }
  `,
  host: { 'data-tk': 'header', '[attr.title]': 'null', '[attr.data-scale]': 'scale() ?? usual()' },
})
export class Header {
  readonly title = input.required<Content>();
  readonly note = input<Content>();
  readonly actions = input<Content>();
  readonly level = input(2, { transform: (value: HeadingLevel | `${HeadingLevel}`) => Number(value) as HeadingLevel });
  readonly scale = input<Scale>();
  protected readonly usual = computed(() => headerScale(this.level()));
}

@Component({
  selector: 'hr[tkDivider], div[tkDivider]',
  imports: [Show],
  template: `@if (label() != null) {
    <span
      ><ng-container *tkShow="label(); let text">{{ text }}</ng-container></span
    >
  }`,
  host: {
    'data-tk': 'divider',
    '[attr.aria-orientation]': `vertical() ? 'vertical' : null`,
    '[attr.ngSkipHydration]': `isVoid ? 'true' : null`,
  },
})
export class Divider {
  readonly vertical = input(undefined, { transform: flag });
  readonly label = input<Content>();
  protected readonly isVoid = inject(HOST_TAG_NAME) === 'hr' && isPlatformServer(inject(PLATFORM_ID));
}
