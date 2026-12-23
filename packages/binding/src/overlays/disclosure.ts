import { createGate } from '../gate';

export interface DisclosureInput {
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
}

export interface DisclosureControl {
  readonly isOpen: boolean;
  sync(el: HTMLDetailsElement | null | undefined, turn?: number): void;
  toggled(el: HTMLDetailsElement): void;
}

export function createDisclosureControl(read: () => DisclosureInput, recheck: () => void): DisclosureControl {
  const first = read();
  const gate = createGate();
  let last = first.open ?? first.defaultOpen ?? false;
  return {
    get isOpen() {
      return read().open ?? last;
    },
    sync(el, turn = 0) {
      const { open: wanted } = read();
      if (!gate.isNew(el, wanted, turn) || wanted === undefined || !el) return;
      last = wanted;
      if (el.open !== wanted) el.open = wanted;
    },
    toggled(el) {
      if (el.open === last) return;
      last = el.open;
      read().onOpenChange?.(last);
      recheck();
    },
  };
}
