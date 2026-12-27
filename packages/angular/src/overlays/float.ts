import { Directive, afterRenderEffect, computed, input, output, signal } from '@angular/core';
import { createFloatControl } from '@tiles-kit/binding';
import type { FloatApi } from '@tiles-kit/binding';
import type { Scale, Tone } from '@tiles-kit/components';
import { flag } from '../binding/attributes';
import { hostElement, useApi, useSync, useTurn } from '../binding/control';
import { makeId } from '../binding/ids';

@Directive({
  host: {
    popover: 'auto',
    '[attr.id]': 'name()',
    '[attr.data-side]': 'side()',
    '[attr.data-align]': 'align()',
    '[attr.data-tone]': `tone() ?? 'c'`,
    '[attr.data-scale]': 'scale()',
  },
})
export abstract class FloatPart {
  readonly id = input<string>();
  readonly open = input(undefined, { transform: flag });
  readonly openChange = output<boolean>();
  readonly side = input<'top' | 'bottom' | 'start' | 'end'>();
  readonly align = input<'start' | 'center' | 'end'>();
  readonly tone = input<Tone>();
  readonly scale = input<Scale>();

  private readonly shared = useApi<FloatApi>();
  readonly api = this.shared[0];

  protected readonly own = makeId();
  readonly name = computed(() => this.id() ?? this.own);
  readonly trigger = signal<HTMLElement | null>(null);

  constructor(control: Parameters<typeof createFloatControl<object>>[0], options: object) {
    const el = hostElement();
    const [turn, recheck] = useTurn();
    const float = createFloatControl(
      control,
      options,
      () => ({
        id: this.name(),
        hasTrigger: this.trigger() !== null,
        open: this.open(),
        onOpenChange: (open) => this.openChange.emit(open),
        expose: this.shared[1],
      }),
      recheck,
    );
    useSync(
      () => float.sync(el, turn()),
      () => float.destroy(),
      true,
    );
  }
}

@Directive({
  selector: 'button[tkTriggerFor]',
  host: { '[attr.popovertarget]': 'tkTriggerFor().name()' },
})
export class TriggerFor {
  readonly tkTriggerFor = input.required<FloatPart>();

  constructor() {
    const el = hostElement();
    afterRenderEffect({
      write: (onCleanup) => {
        const { trigger } = this.tkTriggerFor();
        trigger.set(el);
        onCleanup(() => trigger.update((now) => (now === el ? null : now)));
      },
    });
  }
}
