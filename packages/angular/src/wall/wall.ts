import { Directive, EventEmitter, Output, input, output, signal } from '@angular/core';
import type { Signal } from '@angular/core';
import { WALL_SETTINGS, createWallControl } from '@tiles-kit/binding';
import type { WallApi, WallInput, WallSettings } from '@tiles-kit/binding';
import type { Sizes, WallError, WallInfo } from '@tiles-kit/core';
import { flag, num } from '../binding/attributes';
import { hostElement, useSync, useTurn } from '../binding/control';
import { keepFocus } from './focus';
import type { FocusKeeper } from './focus';

type SettingInputs = { readonly [K in keyof WallSettings]-?: Signal<WallSettings[K]> };

@Directive({ selector: '[tkWall]', exportAs: 'tkWall', host: { 'data-wall': '' } })
export class Wall<Id extends string = string> implements SettingInputs {
  readonly cols = input(undefined, { transform: num });
  readonly breaks = input<WallSettings['breaks']>();
  readonly areas = input<WallSettings['areas']>();
  readonly labels = input<WallSettings['labels']>();
  readonly gap = input(undefined, { transform: num });
  readonly r = input(undefined, { transform: num });
  readonly corner = input<WallSettings['corner']>();
  readonly joint = input<WallSettings['joint']>();
  readonly nest = input<WallSettings['nest']>();
  readonly inset = input(undefined, { transform: num });
  readonly seat = input<WallSettings['seat']>();
  readonly layout = input<WallSettings['layout']>();
  readonly fill = input(undefined, { transform: flag });
  readonly aspect = input(undefined, { transform: num });
  readonly cell = input(undefined, { transform: num });
  readonly rows = input(undefined, { transform: num });
  readonly stiff = input(undefined, { transform: num });
  readonly damp = input(undefined, { transform: num });
  readonly stretch = input(undefined, { transform: num });
  readonly stagger = input(undefined, { transform: num });
  readonly travel = input<WallSettings['travel']>();
  readonly quant = input(undefined, { transform: num });
  readonly tilt = input(undefined, { transform: num });
  readonly ring = input(undefined, { transform: num });

  readonly editing = input(undefined, { transform: flag });
  readonly order = input<readonly Id[]>();
  readonly orderChange = output<Id[]>();
  readonly opened = input<Id | null>();
  readonly openedChange = output<Id | null>();
  readonly sizes = input<Sizes>();
  readonly sizesChange = output<Sizes>();
  readonly laidOut = output<WallInfo<Id>>();
  readonly rested = output();
  @Output() readonly failed = new EventEmitter<WallError>();

  private readonly shared = signal<WallApi<Id> | null>(null);
  readonly api = this.shared.asReadonly();

  private readonly el = hostElement();
  private readonly turn = useTurn();
  private readonly control = createWallControl(() => this.read(), this.turn[1]);
  readonly registry = this.control.registry;
  private focus: FocusKeeper | null = null;

  constructor() {
    useSync(
      () => {
        if (!this.control.api) {
          this.control.mount(this.el);
          this.shared.set(this.control.api as WallApi<Id> | null);
        }
        this.focus ??= keepFocus(this.el);
        this.control.sync(this.turn[0]());
        this.focus.mend();
      },
      () => {
        this.focus?.stop();
        this.control.destroy();
        this.shared.set(null);
      },
      true,
    );
  }

  private read(): WallInput {
    return {
      settings: Object.fromEntries(WALL_SETTINGS.map((name) => [name, this[name]()])),
      editing: this.editing(),
      order: this.order(),
      opened: this.opened(),
      sizes: this.sizes(),
      onOrderChange: (order) => this.orderChange.emit(order as Id[]),
      onOpenedChange: (id) => this.openedChange.emit(id as Id | null),
      onSizesChange: (sizes) => this.sizesChange.emit(sizes),
      onLayout: (info) => this.laidOut.emit(info as WallInfo<Id>),
      onRest: () => this.rested.emit(),
      onError: this.failed.observed ? (error) => this.failed.emit(error) : undefined,
    };
  }
}
