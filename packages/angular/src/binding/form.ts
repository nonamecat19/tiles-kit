import {
  Directive,
  Injector,
  PLATFORM_ID,
  computed,
  effect,
  forwardRef,
  inject,
  signal,
  untracked,
} from '@angular/core';
import type { Signal } from '@angular/core';
import { isPlatformServer } from '@angular/common';
import { DefaultValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type { ControlValueAccessor } from '@angular/forms';
import { hostElement } from './control';

@Directive({
  host: { '(focusout)': 'left($event)', '(document:reset)': 'again($event)' },
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FormLink), multi: true }],
})
export class FormLink<T = unknown> implements ControlValueAccessor {
  private readonly el = hostElement();
  private readonly state = signal<{ readonly value: T | null } | null>(null);
  private readonly isOff = signal(false);
  private change: (value: T) => void = () => {};
  private touch: () => void = () => {};

  isResetting = false;
  readonly written = this.state.asReadonly();
  readonly disabled = this.isOff.asReadonly();

  writeValue(value: T | null | undefined): void {
    this.state.set({ value: value ?? null });
  }

  registerOnChange(change: (value: T) => void): void {
    this.change = change;
  }

  registerOnTouched(touch: () => void): void {
    this.touch = touch;
  }

  setDisabledState(isOff: boolean): void {
    this.isOff.set(isOff);
  }

  send(value: T): void {
    if (!this.state()) return;
    this.state.set({ value });
    this.change(value);
    const { activeElement } = this.el.getRootNode() as Document;
    if (!this.el.contains(activeElement)) this.touch();
  }

  protected left(event: Event): void {
    if (!this.el.contains((event as FocusEvent).relatedTarget as Node | null)) this.touch();
  }

  protected again({ target }: Event): void {
    if (!this.state() || !(target as Element).contains(this.el)) return;
    this.isResetting = true;
    setTimeout(() =>
      setTimeout(() => {
        this.isResetting = false;
        this.state.update((now) => now && { ...now });
      }),
    );
  }
}

@Directive({
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TextLink), multi: true }],
})
export class TextLink extends DefaultValueAccessor {
  private readonly count = signal(0);
  readonly writes = this.count.asReadonly();

  override writeValue(value: unknown): void {
    super.writeValue(value);
    this.count.update((n) => n + 1);
  }
}

export const useForm = <T>(): FormLink<T> => inject<FormLink<T>>(FormLink, { self: true });

export function useFirst<T>(read: () => T): Signal<T> {
  const isServer = isPlatformServer(inject(PLATFORM_ID));
  return computed(() => (isServer ? read() : untracked(read)));
}

export function useStart(): (run: () => void) => void {
  const injector = inject(Injector);
  const isServer = isPlatformServer(inject(PLATFORM_ID));
  return (run) => {
    if (isServer) effect(run, { injector });
    else run();
  };
}
