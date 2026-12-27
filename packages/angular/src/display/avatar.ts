import { Component, ElementRef, afterRenderEffect, computed, input, signal, viewChild } from '@angular/core';
import { initialsOf } from '@tiles-kit/binding';
import type { Scale, Tone } from '@tiles-kit/components';
import { flag, given } from '../binding/attributes';
import { Show } from '../binding/content';
import type { Content } from '../binding/content';

@Component({
  selector: '[tkAvatar]',
  imports: [Show],
  template: `
    @if (icon() == null) {
      <span aria-hidden="true">{{ initials() ?? usual() }}</span>
    } @else {
      <ng-container *tkShow="icon(); let text">{{ text }}</ng-container>
    }
    @if (src() && src() !== broken()) {
      <img #photo [src]="src()" alt="" />
    }
  `,
  host: {
    'data-tk': 'avatar',
    '[attr.role]': `givenRole ?? (name() ? 'img' : null)`,
    '[attr.aria-label]': 'givenLabel ?? (name() || null)',
    '[attr.aria-hidden]': `givenHidden ?? (name() ? null : 'true')`,
    '[attr.data-square]': `square() ? '' : null`,
    '[attr.data-tone]': 'tone()',
    '[attr.data-scale]': 'scale()',
  },
})
export class Avatar {
  readonly name = input<string>();
  readonly src = input<string>();
  readonly initials = input<string>();
  readonly icon = input<Content>();
  readonly square = input(undefined, { transform: flag });
  readonly tone = input<Tone>();
  readonly scale = input<Scale>();

  protected readonly givenRole = given('role');
  protected readonly givenLabel = given('aria-label');
  protected readonly givenHidden = given('aria-hidden');
  protected readonly usual = computed(() => initialsOf(this.name() ?? ''));
  protected readonly broken = signal<string | undefined>(undefined);
  private readonly photo = viewChild<ElementRef<HTMLImageElement>>('photo');

  constructor() {
    afterRenderEffect({
      read: () => {
        const src = this.src();
        this.photo()
          ?.nativeElement.decode()
          .catch(() => {
            if (this.src() === src) this.broken.set(src);
          });
      },
    });
  }
}
