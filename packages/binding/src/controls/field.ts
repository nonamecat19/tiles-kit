import { field } from '@tiles-kit/components';
import type { Field, FieldControl as Control, FieldOptions } from '@tiles-kit/components';
import { createWidgetControl } from '../widget';
import type { WidgetShared } from '../widget';

export type FieldApi = Pick<Field, 'element' | 'control' | 'check' | 'setError'>;

export interface FieldInput extends WidgetShared<FieldApi> {
  error?: string | null | undefined;
  message?: ((control: Control) => string) | undefined;
}

export interface FieldBinding {
  sync(el: HTMLElement | null | undefined): void;
  refresh(): void;
  destroy(): void;
}

const CONTROL =
  '[data-tk="input"],[data-tk="select"],[data-tk="file"],[data-tk="rating"]>input,[data-tk="range"]>input';
const findControl = (el: HTMLElement) => el.querySelector<Control>(CONTROL);

export const hintId = (id: string): string => `${id}-hint`;

export function describedBy(...names: readonly (string | null | undefined | false)[]): string | undefined {
  const all = names.flatMap((text) => (text ? text.split(/\s+/).filter(Boolean) : []));
  return [...new Set(all)].join(' ') || undefined;
}

function nameControl(el: HTMLElement) {
  const controls = [...el.querySelectorAll<HTMLElement>(`${CONTROL},[data-tk="slider"]`)];
  const known = new Set<string>();
  for (const { id } of controls) {
    if (id && known.has(id)) throw new Error('tiles-kit: a Field holds one control; give the second one its own id');
    known.add(id);
  }
  const target = findControl(el) ?? controls[0];
  const label = el.querySelector<HTMLLabelElement>(':scope>label');
  const id = target?.closest('[data-tk="rating"]')?.id || target?.id;
  if (label && id && label.htmlFor !== id) label.htmlFor = id;
}

export function createFieldBinding(read: () => FieldInput): FieldBinding {
  let applied: string | null = null;
  let watched: { el: HTMLElement; stop(): void } | null = null;

  const control = createWidgetControl<HTMLElement, FieldOptions, Field>(() => {
    const { message, expose, mutable } = read();
    return {
      options: { message },
      expose,
      mutable,
      stale: (made) => made.control !== findControl(made.element),
      create(el, options) {
        applied = null;
        return findControl(el) && field(el, options);
      },
    };
  });

  const apply = () => {
    const error = read().error || null;
    if (!control.widget || error === applied) return;
    applied = error;
    control.widget.setError(error);
  };

  const watch = (el: HTMLElement) => {
    const { ownerDocument } = el;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const again = (event: Event) => {
      if (!(event.target as Element).contains(el)) return;
      applied = null;
      clearTimeout(timer);
      timer = setTimeout(apply);
    };
    ownerDocument.addEventListener('submit', again, true);
    return () => {
      clearTimeout(timer);
      ownerDocument.removeEventListener('submit', again, true);
    };
  };

  const unwatch = () => {
    watched?.stop();
    watched = null;
  };

  return {
    sync(el) {
      control.sync(el);
      if (watched?.el !== el) unwatch();
      if (!el) return;
      watched ??= { el, stop: watch(el) };
      nameControl(el);
      control.widget?.refresh();
      apply();
    },
    refresh: () => control.widget?.refresh(),
    destroy() {
      control.destroy();
      unwatch();
    },
  };
}
