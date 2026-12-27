import { inject } from 'vue';
import type { InjectionKey } from 'vue';
import { describedBy } from '@tiles-kit/binding';
import { useDrawn } from '../binding/control';

export interface FieldIds {
  readonly id: string;
  readonly label: string | undefined;
  readonly hint: string | undefined;
  refresh(): void;
}

export const FIELD: InjectionKey<FieldIds | null> = Symbol('tiles-kit field');

export interface Ids {
  id: string | undefined;
  'aria-describedby': string | undefined;
}

export function useField(attrs: Record<string, unknown>): { around: FieldIds | null; ids: () => Ids } {
  const around = inject(FIELD, null);
  const ids = (): Ids => ({
    id: (attrs['id'] as string | undefined) ?? around?.id,
    'aria-describedby': describedBy(attrs['aria-describedby'] as string | undefined, around?.hint),
  });
  let known: string | undefined;
  useDrawn(() => {
    const next = ids()['aria-describedby'];
    if (next === known) return;
    known = next;
    around?.refresh();
  });
  return { around, ids };
}
