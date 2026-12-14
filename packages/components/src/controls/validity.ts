export type FieldControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

interface Reasons {
  limit: string | null;
  server: string | null;
  seen: string;
}

const known = new WeakMap<FieldControl, Reasons>();

export function setReason(control: FieldControl, reason: 'limit' | 'server', message: string | null): void {
  const all = known.get(control) ?? { limit: null, server: null, seen: '' };
  const before = all.server ?? all.limit;
  all[reason] = message;
  known.set(control, all);
  const now = all.server ?? all.limit;
  if (now === null) {
    if (before === null) return;
    const shown = control.validationMessage;
    if (control.validity.customError && shown && all.seen && shown !== all.seen) return;
  }
  control.setCustomValidity(now ?? '');
  all.seen = now === null ? '' : control.validationMessage;
}
