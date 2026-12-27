import { getContext, setContext, untrack } from 'svelte';
import { describedBy } from '@tiles-kit/binding';

export interface FieldIds {
  readonly id: string;
  readonly label: string | undefined;
  readonly hint: string | undefined;
  refresh(): void;
  changed(): void;
}

const KEY = Symbol('tiles-kit field');
export const giveField = (ids: FieldIds): FieldIds => setContext(KEY, ids);

export interface ControlIds {
  readonly inField: boolean;
  readonly id: string | undefined;
  readonly label: string | undefined;
  readonly described: string | undefined;
  readonly marks: { id: string | undefined; 'aria-describedby': string | undefined };
}

export function useIds(id: () => string | null | undefined, own: () => string | null | undefined): ControlIds {
  const around = getContext<FieldIds | undefined>(KEY);
  const described = $derived(describedBy(own(), around?.hint));
  $effect(() => {
    void described;
    untrack(() => around?.refresh());
  });
  $effect(() => {
    untrack(() => around?.changed());
    return () => around?.changed();
  });
  return {
    inField: around !== undefined,
    get id() {
      return id() ?? around?.id;
    },
    get label() {
      return around?.label;
    },
    get described() {
      return described;
    },
    get marks() {
      return { id: this.id, 'aria-describedby': described };
    },
  };
}
