import { Directive, inject, input } from '@angular/core';
import { createNotifyControl } from '@tiles-kit/binding';
import type { Notify, NotifyInput } from '@tiles-kit/binding';
import { num } from '../binding/attributes';
import { hostElement, useSync } from '../binding/control';

@Directive({ selector: '[tkNotifications]', exportAs: 'tkNotifications' })
export class Notifications {
  readonly place = input<NotifyInput['place']>();
  readonly max = input(undefined, { transform: num });
  readonly duration = input(undefined, { transform: num });
  readonly tone = input<NotifyInput['tone']>();
  readonly label = input<string>();
  readonly closeLabel = input<string>();
  readonly words = input<NotifyInput['words']>();

  readonly notify: Notify;

  constructor() {
    const node: Node = hostElement();
    const control = createNotifyControl(
      () => (node.nodeType === 1 ? (node as HTMLElement) : node.parentElement),
      () => ({
        place: this.place(),
        max: this.max(),
        duration: this.duration(),
        tone: this.tone(),
        label: this.label(),
        closeLabel: this.closeLabel(),
        words: this.words(),
      }),
    );
    this.notify = control.notify;
    useSync(
      () => control.sync(),
      () => control.destroy(),
      true,
    );
  }
}

export function injectNotifications(): Notify {
  const around = inject(Notifications, { optional: true });
  if (!around) throw new Error('tiles-kit: injectNotifications() needs an element with tkNotifications above it');
  return around.notify;
}
